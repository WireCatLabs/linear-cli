import { join } from "node:path"
import { resolvePaths } from "@wirecat/cli-base"
import {
  appDoctorCommand,
  appMcpCommand,
  appUpdate,
  commandsCommand,
  configCommand,
  createProgram as createSharedProgram,
  type FirstScreen,
  outputFor,
  ProfileTokenStore,
  type ProgramDefinition,
  type ProgramOptions,
  type RunOptions,
  run as runShared,
  runsCommand,
  skillCommand,
  upgradeCommand,
} from "@wirecat/cli-core"
import type { Command } from "commander"
import { accountCommand } from "./commands/account.js"
import { apiCommand } from "./commands/api.js"
import { sessionCommand } from "./commands/session.js"
import { REFERENCES, trackerCommands } from "./commands/tracker.js"
import { configuration } from "./config.js"
import { IDENTITY, PACKAGE, SERVICE, SKILL } from "./identity.js"

const update = appUpdate({
  packageName: PACKAGE,
  command: IDENTITY.command,
  version: IDENTITY.version,
  entry: import.meta.url,
  statePath: (env) =>
    join(resolvePaths({ appName: IDENTITY.appName, prefix: IDENTITY.envPrefix, env }).state, "update-check.json"),
  // biome-ignore lint/plugin/no-own-settings: the update check runs before any command exists to give baseContext
  enabled: (env) => configuration.resolveSettings({}, { env, needsProfile: false }).updateCheck,
  offVariables: [`${IDENTITY.envPrefix}_NO_UPDATE_CHECK`],
})

const mcpCommand = () =>
  appMcpCommand(IDENTITY, configuration, {
    name: SERVICE,
    untrusted: [
      "issue titles and descriptions, comments, and names that Linear's users wrote",
      "document titles and text, and project names",
    ],
    permissionExample: "api.list=deny",
    skill: SKILL,
    signedIn: (profile, env, keyring) => new ProfileTokenStore({ app: IDENTITY, env, keyring }).signedIn(profile),
  })

const FIRST_SCREEN: FirstScreen = {
  can: [
    { command: "sync", does: "copy what changed in Linear; your open issues become your tasks" },
    { command: "issues search <words>", does: "issues, projects and comments by words, offline" },
    { command: "issues list assignee:none", does: "narrow by team, project, state, label or sprint" },
    { command: "issues show ENG-12", does: "one issue with its state, assignee and comments" },
    { command: 'issues create --title "Fix it"', does: "make an issue: assignee, project, milestone, due day" },
    { command: "issues update ENG-12", does: "change its state, assignee, labels or text in Linear" },
    { command: "issues comments create", does: "comment on an issue" },
    { command: "folders add linear:all", does: "copy project documents too, searchable with wcat" },
  ],
  start: "lnr personal session start",
}

export const definition = (): ProgramDefinition => ({
  app: IDENTITY,
  firstScreen: FIRST_SCREEN,
  // The daily "a newer version exists" line after a command that succeeded; <PREFIX>_NO_UPDATE_CHECK turns it off.
  update,
  // The whole object: cli-core refuses a command by its key only when it gets the permission table too.
  configuration,
  commands: () => [
    commandsCommand(IDENTITY),
    sessionCommand(),
    accountCommand(),
    apiCommand(REFERENCES),
    ...trackerCommands(),
    appDoctorCommand(IDENTITY, configuration, { packageName: PACKAGE }),
    skillCommand(IDENTITY, SKILL),
    mcpCommand(),
    upgradeCommand(IDENTITY, PACKAGE, (command) => ({
      ...outputFor(command),
      installer: () => update.installer({}),
      latest: () => update.latest({}),
      install: (argv) => update.runUpdate(argv, {}),
    })),
    configCommand(IDENTITY, configuration),
    runsCommand(IDENTITY),
  ],
})

export const createProgram = (options?: ProgramOptions): Command => createSharedProgram(definition(), options)

export const run = (argv: string[], options?: RunOptions): Promise<number> => runShared(argv, definition(), options)
