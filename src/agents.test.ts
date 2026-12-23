import { memoryKeyring } from "@wirecat/cli-base"
import { FAKE_MANIFEST_TOKEN, type TrackerManifestFake, trackerManifestFake } from "@wirecat/cli-core/testing"
import { expect, it } from "vitest"
import { API } from "./config.js"
import { definitions } from "./generated/definitions.js"
import { SOURCE } from "./generated/wirecat-config.js"
import { fakeServiceApi } from "./testing/fake-api.js"
import { runCli } from "./testing/harness.js"

const ELSEWHERE = /\b(documentCreate|documentUpdate|project)\(/

// One profile per test: the requests' pace is kept per profile, and a second sync on one would wait for it.
let tests = 0

const setup = async (
  arrange: (tracker: TrackerManifestFake) => void,
  answer: (body: string) => Response | undefined = () => undefined,
) => {
  const keyring = memoryKeyring()
  const profile = `agent${++tests}`
  const tracker = trackerManifestFake(SOURCE, { api: API.manifest, definitions })
  for (const rows of Object.values(tracker.rows)) rows?.splice(2)
  arrange(tracker)
  const rest = fakeServiceApi(FAKE_MANIFEST_TOKEN)
  const asked: string[] = []
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    const body = String(init?.body ?? "")
    asked.push(body)
    const own = answer(body)
    if (own) return own
    return ELSEWHERE.test(body) ? rest.fetch(input, init) : tracker.fetch(input, init)
  }
  const cli = async (...args: string[]) => {
    const ran = await runCli([profile, ...args, ...(args.some((one) => one.startsWith("--json")) ? [] : ["--json"])], {
      keyring,
      service: { fetch },
      stdin: FAKE_MANIFEST_TOKEN,
    })
    return {
      ...ran,
      body: ran.out ? (ran.json() as { items: Record<string, unknown>[]; item: Record<string, unknown> }) : undefined,
    }
  }
  expect((await cli("session", "start")).code).toBe(0)
  const synced = await cli("sync")
  expect(synced.code, synced.err).toBe(0)
  return { cli, asked }
}

const rowOf = (rows: unknown, id: string) =>
  (rows as Record<string, unknown>[]).find((one) => one.id === id) as Record<string, unknown>

const named = async () => {
  const one = await setup((tracker) => {
    Object.assign(rowOf(tracker.rows.user, "user-2"), { name: "Cameron Example", displayName: "cameron" })
    Object.assign(rowOf(tracker.rows.project, "project-1"), { name: "Node.js runtime upgrade Q4" })
    Object.assign(rowOf(tracker.rows.milestone, "milestone-1"), { name: "🩹 Patch day (9–10 Dec)" })
    Object.assign(rowOf(tracker.rows.team, "team-1"), { name: "Engineering", key: "ENG" })
    Object.assign(rowOf(tracker.rows.issue, "issue-1"), {
      identifier: "ENG-525",
      dueDate: "2026-12-04",
      assignee: { id: "user-2" },
    })
  })
  one.asked.length = 0
  return one
}

it("finds issues by a handle, a part of a project's name and a due day, with the names beside the ids", async () => {
  const { cli } = await named()
  const found = await cli("issues", "list", "type:open", "assignee:cameron", 'project:"node.js"', "due:2026-12-04")
  expect(found.body?.items, found.err).toMatchObject([
    {
      identifier: "ENG-525",
      team_key: "ENG",
      project_name: "Node.js runtime upgrade Q4",
      milestone_name: "🩹 Patch day (9–10 Dec)",
      assignee_name: "Cameron Example",
    },
  ])
  const picked = await cli("issues", "list", "due:2026-12-04", "--json=identifier,due_date,project_name")
  expect(picked.body?.items, picked.err).toMatchObject([
    { identifier: "ENG-525", due_date: "2026-12-04", project_name: "Node.js runtime upgrade Q4" },
  ])
  expect((await cli("issues", "list", "due:none")).body?.items).toEqual([])
  expect((await cli("issues", "list", "due:2026-12-01..2026-12-05")).body?.items).toHaveLength(1)
  expect((await cli("milestones", "list", "project:node")).body?.items).toHaveLength(2)
})

it("refuses a filter option on issues list and names the query term that does the same", async () => {
  const { cli } = await named()
  const terms = {
    "--state": "is:open",
    "--label": "label:<name>",
    "--assignee": "assignee:<name>",
    "--since": "updated>=7d",
    "--search": "issues search <words>",
  }
  for (const [option, term] of Object.entries(terms)) {
    const refused = await cli("issues", "list", option, "x")
    expect(refused.body?.items, option).toBeUndefined()
    expect(refused.err, option).toContain(term)
  }
})

it("asks Linear for a project by the id only its site shows", async () => {
  const { cli, asked } = await named()
  const missing = await cli("issues", "list", "project:P-ENG-124")
  // The sample answers an id the copy does not hold.
  expect(missing.err).toContain("no project P-ENG-124")
  expect(asked.filter((body) => body.includes("P-ENG-124"))).toHaveLength(1)
  await cli("issues", "list", "project:nothing-like-it")
  expect(asked).toHaveLength(1)
})

it("a --dry-run shows an issue to make with its ids found, names what refuses it, and fails on a wrong id", async () => {
  const { cli, asked } = await named()
  const args = [
    "issues",
    "create",
    "--title",
    "Synthetic",
    "--team",
    "ENG",
    "--priority",
    "high",
    "--due",
    "2026-12-10",
  ]
  const good = await cli(...args, "--assignee", "cameron", "--milestone", "patch day", "--dry-run")
  expect(good.code, good.err).toBe(0)
  expect(good.body?.item).toMatchObject({
    validation: { targets: "resolved" },
    plan: {
      refused_by: ["issues.assign-others"],
      changes: expect.arrayContaining([
        { field: "assignee", to: { id: "user-2", name: "Cameron Example" } },
        { field: "milestone", to: { id: "milestone-1", name: "🩹 Patch day (9–10 Dec)" } },
        { field: "due_date", to: "2026-12-10" },
      ]),
    },
  })
  expect(JSON.stringify(good.body)).toContain("api.issue-create")
  const whole = await cli(...args, "--milestone", "🩹 Patch day (9–10 Dec)", "--dry-run")
  expect(whole.code, whole.err).toBe(0)
  const every = await cli(
    ...[
      "issues",
      "update",
      "ENG-525",
      "--title",
      "Synthetic",
      "--description",
      "",
      "--team",
      "ENG",
      "--status",
      "name 1",
    ],
    ...["--priority", "", "--add-label", "name 1", "--remove-label", "name 2", "--project", "node.js", "--parent", ""],
    ...["--assignee", "", "--due", "", "--dry-run"],
  )
  expect(every.body?.item, every.err).toMatchObject({ plan: { target: { key: "ENG-525" } } })
  const id = "00000000-0000-4000-8000-000000000000"
  expect((await cli(...args, "--milestone", id, "--dry-run")).code).not.toBe(0)
  const raw = { input: JSON.stringify({ title: "X", teamId: "ENG", projectMilestoneId: id }) }
  expect((await cli("api", "issue-create", "--input", raw.input, "--dry-run")).code).not.toBe(0)
  expect(asked.filter((body) => body.includes("mutation"))).toEqual([])
})

it("a raw api write meets issues.assign-others, takes names, and the next read shows it", async () => {
  const { cli } = await named()
  const refused = await cli("api", "issue-update", "--id", "ENG-525", "--input", '{"assigneeId":"cameron"}')
  expect(refused.err).toContain("issues.assign-others")
  const done = await cli("api", "issue-update", "--id", "ENG-525", "--input", '{"dueDate":"2026-12-11"}')
  expect(done.code, done.err).toBe(0)
  expect((await cli("issues", "show", "ENG-525")).body?.item).toMatchObject({ due_date: "2026-12-11" })
})

it("documents create and update answer the document's url, and take the project by name", async () => {
  const { cli, asked } = await named()
  const made = await cli("documents", "create", "--title", "Notes", "--project", "node.js", "--text", "# Hi")
  expect(made.body?.item, made.err).toMatchObject({
    operation_id: expect.any(String),
    document: { url: expect.any(String), slug_id: expect.any(String) },
  })
  expect(asked.at(-1)).toContain('"projectId":"project-1"')
  const link = "https://linear.app/example/document/notes-0123abcdef01"
  const changed = await cli("documents", "update", link, "--text", "# New")
  expect(changed.code, changed.err).toBe(0)
  expect(asked.at(-1)).toContain('"id":"0123abcdef01"')
  const preview = await cli("documents", "create", "--title", "Notes", "--project", "nowhere", "--dry-run")
  expect(preview.code).not.toBe(0)
  expect((await cli("documents", "update", link)).err).toContain("--title, --text or --project")
})

it("documents update fails when Linear answers success: false, though it names the document", async () => {
  const { cli } = await setup(
    () => undefined,
    (body) =>
      body.includes("documentUpdate(")
        ? Response.json({ data: { documentUpdate: { success: false, document: { id: "d-1", url: "https://x" } } } })
        : undefined,
  )
  const id = "00000000-0000-4000-8000-000000000000"
  const refused = await cli("documents", "update", id, "--title", "Example")
  expect(refused.code).not.toBe(0)
  expect(refused.body).toBeUndefined()
  expect(refused.err).toContain("success: false")
})

it("milestones, an issue's comments, and every field of a create and a label change, previewed", async () => {
  const { cli } = await named()
  const ok = async (...args: string[]) => {
    const ran = await cli(...args)
    expect(ran.code, ran.err).toBe(0)
    return ran.body
  }
  expect((await ok("milestones", "list", "--limit", "10", "--page", "1"))?.items).toHaveLength(2)
  expect((await ok("issues", "comments", "list", "ENG-525", "--limit", "10", "--page", "1"))?.items).toBeDefined()
  await ok(
    ...["milestones", "create", "--title", "GA", "--project", "node.js", "--description", "Synthetic"],
    ...["--due", "2026-12-20", "--dry-run"],
  )
  await ok(
    ...["issues", "create", "--title", "Synthetic", "--team", "ENG", "--description", "Synthetic"],
    ...["--status", "name 1", "--label", "name 1", "--project", "node.js", "--parent", "ENG-525", "--dry-run"],
  )
  await ok("issues", "update", "ENG-525", "--label", "name 1", "--milestone", "name 2", "--dry-run")
  const link = "https://linear.app/example/document/notes-0123abcdef01"
  await ok("documents", "update", link, "--title", "Notes", "--project", "node.js", "--dry-run")
})
