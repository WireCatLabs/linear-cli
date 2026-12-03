import { Readable } from "node:stream"
import { TRACKER_WRITE_KEYS } from "@wirecat/cli-core"
import { neverAnswers, runScopeCases } from "@wirecat/cli-core/testing"
import { describe, it } from "vitest"
import { API } from "./config.js"
import { definition } from "./program.js"
import { FAKE_API_TOKEN as FAKE_TOKEN, fakeServiceApi } from "./testing/fake-api.js"
import { signedIn } from "./testing/harness.js"

const stdin = () => Object.assign(Readable.from([FAKE_TOKEN]), { isTTY: false })

describe("each remote command runs inside cli-core's run", () => {
  const cases = runScopeCases({
    definition: definition(),
    commands: {
      "session start": ["personal", "session", "start"],
      "session status": ["personal", "session", "status", "--check"],
      "folders add": ["personal", "folders", "add", "project-1"],
    },
    skip: {
      ...Object.fromEntries(
        API.manifest.operations.map((operation) => [
          `api ${operation.command}`,
          "cli-core's serviceApiCommand runs it in its run; src/api.test.ts sends each one",
        ]),
      ),
      "mcp serve": "listens until stopped",
      "memories extract": "needs a synced document and a model; cli-core's documents kit runs it in its run",
      "issues list": "asks Linear only for a project's own id such as P-ENG-12; src/agents.test.ts does",
      "documents create": "needs a synced copy: src/agents.test.ts runs it",
      "documents update": "needs a synced copy: src/agents.test.ts runs it",
      sync: "cli-core's addTrackerCommands runs it in its run; src/tracker-contracts.test.ts syncs",
      ...Object.fromEntries(
        Object.entries(TRACKER_WRITE_KEYS).map(([, key]) => [
          key.replaceAll(".", " "),
          "cli-core's addTrackerCommands runs it in its run; it needs a synced copy: src/writes.test.ts runs it",
        ]),
      ),
      doctor:
        "cli-core's appDoctorCommand answers --online outside a run of its own; drop this once core runs it inside",
    },
    answering: () => ({ keyring: signedIn(), fetch: fakeServiceApi().fetch, stdin: stdin() }),
    silent: () => ({ keyring: signedIn(), fetch: neverAnswers, stdin: stdin() }),
  })
  for (const one of cases) it(one.name, () => one.run())
})
