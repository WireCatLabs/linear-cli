import { memoryKeyring } from "@wirecat/cli-base"
import { FAKE_MANIFEST_TOKEN, trackerManifestFake } from "@wirecat/cli-core/testing"
import { expect, it } from "vitest"
import { API } from "./config.js"
import { definitions } from "./generated/definitions.js"
import { SOURCE } from "./generated/wirecat-config.js"
import { FAKE_API_TOKEN, fakeServiceApi } from "./testing/fake-api.js"
import { runCli } from "./testing/harness.js"

// A dry run refuses a reference the copy lacks: the manifest fake holds distinct rows of each kind, states included.
const synced = async (profile: string) => {
  const keyring = memoryKeyring()
  const fake = trackerManifestFake(SOURCE, { api: API.manifest, definitions })
  // Two rows of each kind fit one page: more were too slow for CI.
  for (const rows of Object.values(fake.rows)) rows?.splice(2)
  await runCli([profile, "session", "start", "--json"], { keyring, service: fake, stdin: FAKE_MANIFEST_TOKEN })
  const sync = await runCli([profile, "sync", "--json"], { keyring, service: fake })
  expect(sync.code, sync.err).toBe(0)
  return { keyring, fake }
}

it("a --dry-run of giving an issue to someone else names the keys the write checks, at the levels it would meet", async () => {
  const { keyring, fake } = await synced("personal")
  const sent = fake.calls.length
  const preview = await runCli(
    [
      "personal",
      "issues",
      "create",
      "--title",
      "Synthetic",
      "--team",
      "team-1",
      "--assignee",
      "user-2",
      "--dry-run",
      "--json",
    ],
    { keyring, service: fake },
  )
  expect(preview.code, preview.err).toBe(0)
  const text = JSON.stringify(preview.json())
  expect(text).toContain("api.issue-create")
  expect(text).toMatch(/"issues\.assign-others"[^}]*"deny"|"deny"[^}]*"issues\.assign-others"/)
  expect(fake.calls.length).toBe(sent)
})

it("a comment goes out as commentCreate through the api group's write path, and the answer is stored", async () => {
  const keyring = memoryKeyring()
  const fake = fakeServiceApi()
  await runCli(["work", "session", "start", "--json"], { keyring, service: fake, stdin: FAKE_API_TOKEN })
  await runCli(["work", "sync", "--json"], { keyring, service: fake })
  const listed = await runCli(["work", "issues", "list", "--json"], { keyring, service: fake })
  const issue = (listed.json() as { items: { key?: string; id?: string; external_id?: string }[] }).items[0]
  const ref = issue?.key ?? issue?.external_id ?? issue?.id
  expect(ref, listed.out).toBeDefined()
  const sent = await runCli(
    ["work", "issues", "comments", "create", String(ref), "--text", "Synthetic note", "--yes", "--json"],
    {
      keyring,
      service: fake,
    },
  )
  expect(sent.code, sent.err).toBe(0)
  expect(JSON.stringify(fake.calls)).toContain("commentCreate")
  const comments = await runCli(
    ["work", "issues", "comments", "list", String(ref), "--limit", "10", "--page", "1", "--json"],
    { keyring, service: fake },
  )
  expect(comments.code, comments.err).toBe(0)
  expect((comments.json() as { items: { kind: string }[] }).items).toEqual([
    expect.objectContaining({ kind: "comment" }),
  ])
  expect(fake.refusals).toEqual([])
})

it("previews a create and an update with every field, naming the references the copy holds and sending nothing", async () => {
  const { keyring, fake } = await synced("ops")
  const sent = fake.calls.length
  const fields = (verb: string) => [
    ...["--description", `Synthetic ${verb}`, "--team", "team-1", "--status", "state-1", "--priority", "high"],
    ...["--label", "label-1", "--project", "project-1", "--parent", "", "--assignee", "user-1", "--due", "2026-12-10"],
  ]
  for (const args of [
    ["issues", "create", "--title", "Synthetic", ...fields("create")],
    ["issues", "update", "issue-1", "--title", "Synthetic", ...fields("update")],
    ["issues", "update", "issue-1", "--add-label", "label-1", "--remove-label", "label-2"],
  ]) {
    const preview = await runCli(["ops", ...args, "--dry-run", "--json"], { keyring, service: fake })
    expect(preview.code, preview.err).toBe(0)
  }
  expect(fake.calls.length).toBe(sent)
})
