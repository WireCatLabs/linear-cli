import { join } from "node:path"
import { resolvePaths } from "@wirecat/cli-base"
import { annotate } from "@wirecat/cli-base/commands"
import {
  type AccountRemoval,
  accountRemoveCommand,
  LOCAL_READ,
  LOCAL_WRITE,
  ProfileTokenStore,
} from "@wirecat/cli-core"
import { Command } from "commander"
import { configuration } from "../config.js"
import { SOURCE } from "../generated/wirecat-config.js"
import { IDENTITY } from "../identity.js"

const removal: AccountRemoval = {
  // Linear revokes a personal API key only in its own settings (Settings → Account → Security & access).
  signOut: async (profile, { env, keyring }) => {
    const gone = new ProfileTokenStore({ app: IDENTITY, env, ...(keyring ? { keyring } : {}) }).remove(profile)
    return { revoked: null, removed: gone.length ? [`the Linear API key of ${profile}`] : [] }
  },
  // The chosen projects and the documents sync's state and snapshots; the store's copy is kept or deleted by the flag.
  dataFiles: (profile, { env }) => [
    join(resolvePaths({ appName: IDENTITY.appName, prefix: IDENTITY.envPrefix, env }).state, "profiles", profile),
  ],
}

export const accountCommand = (): Command =>
  annotate(new Command("account"), { effects: LOCAL_READ })
    .description("this profile on this computer")
    .addCommand(
      accountRemoveCommand(IDENTITY, removal, {
        provider: SOURCE.provider,
        resolveSettings: configuration.resolveSettings,
        effects: LOCAL_WRITE,
      }),
    )
