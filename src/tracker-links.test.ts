import { tmpdir } from "node:os"
import { join } from "node:path"
import { openStore, syncTracker } from "@wirecat/cli-core"
import { trackerManifestFixture } from "@wirecat/cli-core/testing"
import { expect, it } from "vitest"
import { API } from "./config.js"
import { definitions } from "./generated/definitions.js"
import { HOOK_OPTIONS, SOURCE } from "./generated/wirecat-config.js"
import { issueLinks } from "./hooks.js"

it("keeps an issue's branch, GitHub links and relations from a sync, and drops a link removed in Linear", async () => {
  const fixture = trackerManifestFixture(SOURCE, { api: API.manifest, definitions, ...HOOK_OPTIONS })
  const { fake } = fixture
  for (const rows of Object.values(fake.rows)) rows?.splice(2)
  // Issues alone: each kind is several store writes a sync, and all eight were too slow for CI.
  const source = Object.create(fixture.source, {
    traits: { value: { ...fixture.source.traits, kinds: ["issue"] } },
  }) as typeof fixture.source
  const store = await openStore({ path: join(tmpdir(), "links.db") })
  const account = { provider: "linear", account: "user-1" } as const
  let now = Date.parse("2026-12-01T10:00:00Z")
  const sync = async () => {
    now += 60_000
    await syncTracker(source, store, account, { now })
  }
  const issue = fake.rows.issue?.find((one) => one.id === "issue-1") as Record<string, unknown>
  Object.assign(issue, {
    branchName: "slava/eng-1-fix-login",
    attachments: {
      nodes: [{ id: "attachment-1", url: "https://github.com/example/app/pull/7", sourceType: "github" }],
    },
    relations: { nodes: [{ id: "relation-1", type: "blocks", relatedIssue: { id: "issue-2" } }] },
  })
  fake.touch("issue", "issue-1")
  await sync()
  expect((await store.tracker.get(account, "issue", "issue-1"))?.record).toMatchObject({
    branchName: "slava/eng-1-fix-login",
    attachments: [{ id: "attachment-1", url: "https://github.com/example/app/pull/7", source_type: "github" }],
    relations: [{ id: "relation-1", type: "blocks", issue: "issue-2" }],
  })

  Object.assign(issue, { attachments: { nodes: [] }, relations: { nodes: [] } })
  fake.touch("issue", "issue-1")
  await sync()
  expect((await store.tracker.get(account, "issue", "issue-1"))?.record).toMatchObject({
    branchName: "slava/eng-1-fix-login",
    attachments: [],
    relations: [],
  })
  expect(fake.refusals).toEqual([])
  await store.close()
})

it("reads only what the row holds: a link without its id or URL is dropped, and an unselected list stays unsaid", () => {
  expect(
    issueLinks({
      attachments: { nodes: [{ id: "attachment-1", url: "https://example.com" }, { id: "attachment-2" }] },
      relations: { nodes: [{ id: "relation-1", type: "related", relatedIssue: null }] },
    }),
  ).toEqual({
    attachments: [{ id: "attachment-1", url: "https://example.com", source_type: null }],
    relations: [],
  })
  expect(issueLinks({ id: "issue-1" })).toEqual({})
})
