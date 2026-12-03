import { defineCli } from "@wirecat/cli-core"

const page = "pageInfo { hasNextPage endCursor }"
const times = "createdAt updatedAt archivedAt"
const timeMap = { createdAt: "createdAt", updatedAt: "updatedAt", archivedAt: "archivedAt" }
// Linear hides archived rows unless asked; the copy keeps them, marked.
const all = { first: 100, includeArchived: true }
const issueFields =
  "identifier title description url priority dueDate completedAt canceledAt state { id } team { id } " +
  "project { id } projectMilestone { id } cycle { id } assignee { id } creator { id } parent { id } labels { nodes { id } } trashed"
const milestoneFields = "name description targetDate project { id }"
const commentFields = "body url issue { id } user { id }"
// Linear's own GitHub links, which src/hooks.ts adds to the issue: cli-core's map has no field for them.
const issueLinkFields =
  "branchName attachments { nodes { id url sourceType } } relations { nodes { id type relatedIssue { id } } }"

// Three calls per kind: everything, what changed since the cursor, and every id for the deletion pass, which selects
// only the id, to keep Linear's complexity points low.
const kind = (operation: string, fields: string, extra: Record<string, unknown> = {}) => {
  const selection = `nodes { id ${times} ${fields} } ${page}`
  return {
    list: { operation, variables: { ...all, ...extra }, selection },
    changes: {
      operation,
      variables: { ...all, ...extra, orderBy: "updatedAt", filter: { updatedAt: { gte: "{since}" } } },
      selection,
      since: "iso" as const,
    },
    ids: { operation, variables: { ...all, ...extra }, selection: `nodes { id } ${page}` },
  }
}

export default defineCli({
  identity: {
    command: "linear",
    package: "@wirecat/linear-cli",
    prefix: "WCLINEAR",
    service: "Linear",
    owner: "WireCatLabs",
  },
  spec: { kind: "graphql", from: "https://api.linear.app/graphql" },
  // The copy is keyed by the user, not the workspace: Linear shows each member other teams, and a deletion pass over
  // one member's view would mark another's private issues deleted.
  auth: { preset: "token", verify: { operation: "viewer", id: "id", name: "name" } },
  category: "tracker",
  hooks: "./src/hooks.ts",
  source: {
    provider: "linear",
    kinds: ["team", "user", "state", "label", "project", "milestone", "sprint", "issue", "comment"],
    entities: {
      team: { ...kind("teams", "name key"), map: { externalId: "id", name: "name", key: "key", ...timeMap } },
      user: {
        // Deactivated members still authored issues and comments.
        ...kind("users", "name displayName email active", { includeDisabled: true }),
        map: {
          externalId: "id",
          name: "name",
          handle: "displayName",
          email: "email",
          active: "active",
          ...timeMap,
        },
      },
      state: {
        ...kind("workflowStates", "name type position team { id }"),
        map: { externalId: "id", name: "name", type: "type", team: "team.id", position: "position", ...timeMap },
      },
      label: {
        ...kind("issueLabels", "name team { id }"),
        map: { externalId: "id", name: "name", team: "team.id", ...timeMap },
      },
      project: {
        // A nested list with no size counts as 50 rows of Linear's complexity points; 50 a page stays well under the
        // 10,000 a query may cost. https://linear.app/developers/rate-limiting
        ...kind(
          "projects",
          "name slugId description url targetDate status { type } lead { id } teams { nodes { id } }",
          {
            first: 50,
          },
        ),
        map: {
          externalId: "id",
          name: "name",
          slug: "slugId",
          description: "description",
          status: "status.type",
          lead: "lead.id",
          teams: { each: "teams.nodes", id: "id" },
          targetDate: "targetDate",
          url: "url",
          ...timeMap,
        },
      },
      milestone: {
        ...kind("projectMilestones", milestoneFields),
        map: {
          externalId: "id",
          name: "name",
          description: "description",
          project: "project.id",
          targetDate: "targetDate",
          ...timeMap,
        },
      },
      // Linear's cycles; most have no name, and the copy titles them by number.
      sprint: {
        ...kind("cycles", "number name description startsAt endsAt completedAt team { id }"),
        map: {
          externalId: "id",
          name: "name",
          number: "number",
          description: "description",
          team: "team.id",
          startsAt: "startsAt",
          endsAt: "endsAt",
          completedAt: "completedAt",
          ...timeMap,
        },
      },
      issue: {
        // Trashing an issue leaves its updatedAt, so only the daily id pass sees it: it reads trashed to leave it out.
        // A selection takes no arguments, so each nested list counts as 50 rows: labels 55 points, attachments 65,
        // relations 115, about 245 an issue. 25 a page is about 6,100 of the 10,000 a query may cost.
        ...kind("issues", `${issueFields} ${issueLinkFields}`, { first: 25 }),
        ids: { operation: "issues", variables: all, selection: `nodes { id trashed } ${page}` },
        map: {
          externalId: "id",
          key: "identifier",
          title: "title",
          description: "description",
          state: "state.id",
          team: "team.id",
          project: "project.id",
          milestone: "projectMilestone.id",
          sprint: "cycle.id",
          assignee: "assignee.id",
          creator: "creator.id",
          labels: { each: "labels.nodes", id: "id" },
          parent: "parent.id",
          priority: "priority",
          dueDate: "dueDate",
          completedAt: "completedAt",
          canceledAt: "canceledAt",
          url: "url",
          deleted: "trashed",
          ...timeMap,
        },
      },
      comment: {
        ...kind("comments", commentFields),
        map: { externalId: "id", issue: "issue.id", body: "body", author: "user.id", url: "url", ...timeMap },
      },
    },
    self: { call: { operation: "viewer" }, path: "id" },
    // A workspace's own project ids (P-ENG-12) are no field of Project, only what project(id:) and its filter take.
    identified: {
      project: {
        pattern: "^[A-Z]+-[A-Z0-9]+-\\d+$",
        call: { operation: "project", variables: { id: "{id}" }, selection: "id" },
        path: "id",
      },
    },
    // The mutation answers the written row, read with the kind's own map, so no second read follows a write.
    writes: {
      issue: {
        create: {
          operation: "issueCreate",
          variables: { input: "{values}" },
          selection: `success issue { id ${times} ${issueFields} }`,
          items: "issue",
        },
        update: {
          operation: "issueUpdate",
          variables: { id: "{id}", input: "{values}" },
          selection: `success issue { id ${times} ${issueFields} }`,
          items: "issue",
        },
        fields: {
          title: { to: "title" },
          description: { to: "description" },
          team: { to: "teamId" },
          state: { to: "stateId" },
          assignee: { to: "assigneeId" },
          priority: { to: "priority" },
          labels: { to: "labelIds" },
          addLabels: { to: "addedLabelIds" },
          removeLabels: { to: "removedLabelIds" },
          project: { to: "projectId" },
          milestone: { to: "projectMilestoneId" },
          dueDate: { to: "dueDate" },
          parent: { to: "parentId" },
        },
      },
      comment: {
        create: {
          operation: "commentCreate",
          variables: { input: "{values}" },
          selection: `success comment { id ${times} ${commentFields} }`,
          items: "comment",
        },
        fields: { issue: { to: "issueId" }, body: { to: "body" } },
      },
      milestone: {
        create: {
          operation: "projectMilestoneCreate",
          variables: { input: "{values}" },
          selection: `success projectMilestone { id ${times} ${milestoneFields} }`,
          items: "projectMilestone",
        },
        fields: {
          name: { to: "name" },
          description: { to: "description" },
          project: { to: "projectId" },
          targetDate: { to: "targetDate" },
        },
      },
    },
  },
})
