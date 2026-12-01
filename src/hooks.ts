import { crmValues, type TrackerManifestHooks } from "@wirecat/cli-core"

// Only ids, URLs and Linear's own enums: cli-core marks a fixed list of an issue's fields untrusted, so a PR title or
// an integration's metadata would reach an agent unmarked (docs/dev/DESIGN.md).
interface Attachment {
  id: string
  url: string
  source_type: string | null
}

interface Relation {
  id: string
  type: string
  issue: string
}

interface IssueLinks {
  branchName?: string
  attachments?: Attachment[]
  relations?: Relation[]
}

type Raw = crmValues.CrmRaw

// A list the read did not select stays undefined, so the store keeps what it had: a read never erases by omission.
const nodesOf = (raw: Raw, field: string): Raw[] | undefined => {
  const connection = raw[field]
  return crmValues.isRaw(connection) && Array.isArray(connection.nodes) ? crmValues.rawsOf(connection.nodes) : undefined
}

const text = (value: unknown): string | null => (typeof value === "string" ? value : null)

export const issueLinks = (raw: Raw): IssueLinks => {
  const links: IssueLinks = {}
  const branchName = text(raw.branchName)
  if (branchName !== null) links.branchName = branchName
  const attachments = nodesOf(raw, "attachments")
  if (attachments)
    links.attachments = attachments.flatMap((one) => {
      const id = text(one.id)
      const url = text(one.url)
      return id && url ? [{ id, url, source_type: text(one.sourceType) }] : []
    })
  const relations = nodesOf(raw, "relations")
  if (relations)
    links.relations = relations.flatMap((one) => {
      const id = text(one.id)
      const type = text(one.type)
      const issue = text(crmValues.fieldOf(one.relatedIssue, "id"))
      return id && type && issue ? [{ id, type, issue }] : []
    })
  return links
}

export const hooks: TrackerManifestHooks = {
  after: {
    issue: (record, raw) => ({ ...record, ...issueLinks(raw) }),
  },
}
