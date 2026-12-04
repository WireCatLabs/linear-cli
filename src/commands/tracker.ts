import { CliError } from "@wirecat/cli-base"
import {
  addTrackerCommands,
  baseContext,
  type MessageStore,
  openCrmStore,
  recalledAccount,
  serviceApiCall,
  serviceApiWriter,
  storeKeyOf,
  TRACKER_WRITES,
  type TrackerRun,
  trackerApiReferences,
  trackerSourceFromManifest,
  trackerWriterFromManifest,
} from "@wirecat/cli-core"
import { Command } from "commander"
import { API, configuration } from "../config.js"
import { contextOf, tokenOf } from "../context.js"
import { HOOK_OPTIONS, SOURCE } from "../generated/wirecat-config.js"
import { IDENTITY } from "../identity.js"
import { API_OPTIONS } from "./api.js"
import { documentWrites } from "./document-writes.js"
import { linearDocuments } from "./documents.js"

// cli-core seeds linear as a tracker in its registry, so the store gets no provider entry from here.
const openStore = async (env: NodeJS.ProcessEnv, { readOnly = false } = {}): Promise<MessageStore> => {
  const { ensureSqlite } = await import("@wirecat/cli-core/start")
  await ensureSqlite()
  const { openStore: open, storePath } = await import("@wirecat/cli-core")
  return open({
    path: storePath(env),
    env,
    command: IDENTITY.command,
    storeKey: storeKeyOf(IDENTITY),
    version: IDENTITY.version,
    ...(readOnly ? { readOnly } : {}),
  })
}

// The account is the one `session start` checked the token against; the store keeps each account's rows apart.
const accountOf = (command: Command) => {
  const { env, profile } = contextOf(command)
  const account = recalledAccount(IDENTITY, SOURCE.provider, profile, env)
  if (!account)
    throw new CliError(
      "authentication_error",
      `${profile} is not signed in; run ${IDENTITY.command} ${profile} session start`,
      { reason: "session.missing" },
    )
  return account
}

// Every write goes through the api group's own write path, with its keys: never a second door.
const write = serviceApiWriter(API_OPTIONS)

const open = async (command: Command, { readOnly }: { readOnly: boolean }): Promise<TrackerRun> => {
  const { env, profile } = contextOf(command)
  const { store, account } = await openCrmStore({
    app: IDENTITY,
    env,
    profile,
    readOnly,
    provider: SOURCE.provider,
    open: openStore,
    account: () => accountOf(command),
  })
  const call = serviceApiCall({
    manifest: API.manifest,
    service: API.service,
    fetch: API_OPTIONS.fetch(command),
    token: () => tokenOf(command),
  })
  let source: ReturnType<typeof trackerSourceFromManifest> | undefined
  return {
    account,
    store,
    source: () => (source ??= trackerSourceFromManifest(SOURCE, { api: API.manifest, call, ...HOOK_OPTIONS })),
    writes: (invoked) => ({
      writer: trackerWriterFromManifest(SOURCE, { api: API.manifest, write, command: invoked }),
      app: IDENTITY,
      env,
      settings: () => baseContext(invoked, configuration.resolveSettings).settings,
    }),
    close: () => store.close(),
  }
}

/** What a raw `api` write and the documents writes know of the copy: names for ids, the shared keys, the answer kept. */
export const REFERENCES = trackerApiReferences(SOURCE, { api: API.manifest, open })

/**
 * cli-core's tracker commands over the source wirecat.config.ts describes (sync, issues, the lists and the writes),
 * and its documents commands, whose sync runs as the second part of the tracker's one `sync`.
 */
export const trackerCommands = (): Command[] => {
  const library = linearDocuments()
  const holder = new Command(IDENTITY.command)
  addTrackerCommands(holder, {
    app: IDENTITY,
    open,
    writes: TRACKER_WRITES,
    milestones: true,
    identifiers: true,
    documents: library.sync,
  })
  const documents = library.commands.find((one) => one.name() === "documents")
  for (const one of documentWrites(REFERENCES, write)) documents?.addCommand(one)
  return [...library.commands, ...holder.commands]
}
