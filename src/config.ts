import {
  type Configuration,
  commandPermissions,
  serviceApiOperations,
  serviceApiPermissions,
  settingsFor,
  TRACKER_WRITE_DEFAULTS,
  TRACKER_WRITE_EXTRA_KEYS,
  trackerAlsoChecks,
} from "@wirecat/cli-core"
import * as manifest from "./generated/manifest.js"
import { IDENTITY } from "./identity.js"

/** Each command is checked against its own path (`notes.list`); add the keys a command checks inside itself. */
// The keys a delete or a share checks come from `permissions` in scripts/generate.ts. The operations the api group
// cannot offer are left out: one that answers with a credential (the CLI signs in through `session`) and a body it
// cannot send, such as a multipart form.
export const API = {
  manifest: { ...manifest, operations: serviceApiOperations(manifest).offered },
  service: "Linear",
}

const shared = serviceApiPermissions(API)
// An issues write also checks its operation's api key, so --dry-run names it beside the command's own.
const API_KEYS = {
  create: "api.issue-create",
  update: "api.issue-update",
  comment: "api.comment-create",
  milestone: "api.project-milestone-create",
} as const
const DOCUMENT_KEYS: Readonly<Record<string, string[]>> = {
  "documents create": ["api.document-create"],
  "documents update": ["api.document-update"],
}
const trackerKeys = trackerAlsoChecks((one) => [API_KEYS[one]])
export const permissions = commandPermissions({
  ...shared,
  // Without the tracker's defaults a --dry-run would call issues.assign-others allowed while the write refuses it.
  defaults: { ...shared.defaults, ...TRACKER_WRITE_DEFAULTS },
  extra: [...shared.extra, ...TRACKER_WRITE_EXTRA_KEYS],
  alsoChecks: (path) => [
    ...trackerKeys(path),
    ...(DOCUMENT_KEYS[path.join(" ")] ?? []),
    ...shared.alsoChecks(path),
  ],
})

export const configuration: Configuration = settingsFor(IDENTITY, { permissions })
