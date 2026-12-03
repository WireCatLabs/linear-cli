import { join } from "node:path"
import { type ApiModel, adaptGraphql, readGraphql } from "@wirecat/cli-base/codegen"
import config from "../wirecat.config.ts"

const URL = "https://api.linear.app/graphql"

const { issue, comment, milestone } = config.source.writes
const document = "success document { id title slugId url updatedAt project { id } }"
const project = "success project { id name slugId url targetDate }"
/**
 * What a raw write answers: the link to open, and for an issue, comment or milestone the fields the copy keeps, so the
 * next read shows the write. The default is the id alone.
 */
const ANSWERS: Readonly<Record<string, string>> = {
  issueCreate: issue.create.selection,
  issueUpdate: issue.update.selection,
  commentCreate: comment.create.selection,
  projectMilestoneCreate: milestone.create.selection,
  projectMilestoneUpdate: milestone.create.selection,
  documentCreate: document,
  documentUpdate: document,
  projectCreate: project,
  projectUpdate: project,
}

/** The schema as committed; readGraphql refuses one whose hash no longer matches provenance.json. */
export const specModel = async (root: string): Promise<{ model: ApiModel; notes: string[] }> => {
  const dir = join(root, "spec/linear")
  const model = adaptGraphql(readGraphql(dir), {
    url: URL,
    sourceUrl: URL,
    // As each scalar's description in the schema says it travels.
    scalars: {
      DateTime: { type: "string" },
      DateTimeOrDuration: { type: "string" },
      Duration: { type: "union", of: [{ type: "string" }, { type: "number" }] },
      JSON: { type: "unknown" },
      JSONObject: { type: "unknown" },
      TimelessDate: { type: "string" },
      TimelessDateOrDuration: { type: "string" },
      UUID: { type: "string" },
    },
    // Each name is also a mutation, and both would get one id. Kept: the mutation, which changes a project or an
    // initiative; left out: the query, which reads one status post of it.
    exclude: {
      "query.projectUpdate": "a mutation of the same name takes its id; the query reads one project status post",
      "query.initiativeUpdate": "a mutation of the same name takes its id; the query reads one initiative status post",
    },
  })
  for (const { binding } of model.operations) {
    const selection = binding.kind === "graphql" ? ANSWERS[binding.field] : undefined
    if (binding.kind === "graphql" && selection) binding.selection = `lastSyncId ${selection}`
  }
  return { model, notes: [] }
}
