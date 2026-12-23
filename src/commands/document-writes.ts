import { CliError } from "@wirecat/cli-base"
import { annotate } from "@wirecat/cli-base/commands"
import {
  bufferedInput,
  commandPath,
  itemOf,
  outputFor,
  plansPreview,
  REMOTE_WRITE,
  renderAnswer,
  type ServiceApiReferences,
  type ServiceApiWrite,
  snakeKeys,
} from "@wirecat/cli-core"
import { Command } from "commander"
import { API } from "../config.js"
import { contextOf } from "../context.js"
import { IDENTITY } from "../identity.js"

interface Typed {
  title?: string
  text?: string
  project?: string
}

const UUID = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i

/** The id, or the slug id a document's link ends with: both are what documentUpdate takes. */
const documentId = (typed: string) =>
  typed.match(UUID)?.[0] ?? typed.match(/linear\.app\/.*\/document\/(?:[^/?#]*-)?([0-9a-f]+)(?:[/?#]|$)/i)?.[1] ?? typed

/**
 * `documents create` and `documents update`, through the api group's own write path. `--text` takes the text or `-`,
 * never a file's path: an agent steered by a document must not publish a file from this computer.
 */
export const documentWrites = (references: ServiceApiReferences, write: ServiceApiWrite): Command[] => {
  const operationOf = (id: string) => {
    const found = API.manifest.operations.find((one) => one.id === id)
    if (!found) throw new CliError("configuration_error", `Linear's manifest has no ${id}`)
    return found
  }
  const bodyOf = (document: string | undefined, { title, text, project }: Typed) => {
    const input = {
      ...(title === undefined ? {} : { title }),
      ...(text === undefined ? {} : { content: text }),
      ...(project === undefined ? {} : { projectId: project }),
    }
    if (!Object.keys(input).length)
      throw new CliError("validation_error", "give what to change: --title, --text or --project", { sent: false })
    return { ...(document === undefined ? {} : { id: documentId(document) }), input }
  }
  const command = (name: "create" | "update", does: string, examples: string[]) => {
    const operation = operationOf(name === "create" ? "documentCreate" : "documentUpdate")
    const one = annotate(new Command(name), { effects: REMOTE_WRITE, offline: false, examples }).description(does)
    if (name === "update") one.argument("<document>", "the document's id or its Linear link")
    const target = (self: Command) => (name === "update" ? (self.processedArgs[0] as string) : undefined)
    plansPreview(one, async (self) => {
      const body = bodyOf(target(self), self.opts<Typed>())
      return (await references.resolve(self, operation, body, { preview: true })).plan
    })
    return one.action(async function (this: Command) {
      const typed = this.opts<Typed>()
      const { environment } = contextOf(this)
      const text =
        typed.text === "-" ? (await bufferedInput(environment.stdin ?? process.stdin)).toString("utf8") : typed.text
      const { body, keys } = await references.resolve(
        this,
        operation,
        bodyOf(target(this), { ...typed, ...(text === undefined ? {} : { text }) }),
        { preview: false },
      )
      const { operation_id, result } = await write(
        this,
        operation.id,
        { path: {}, query: {}, headers: {}, fields: {}, body: JSON.stringify(body) },
        { keys: [commandPath(this).replaceAll(" ", "."), ...keys] },
      )
      const { document, success } = result as { document?: Record<string, unknown>; success?: boolean }
      if (success === false)
        throw new CliError(
          "provider_error",
          `Linear answered success: false to ${operation.command}: it did not make the change`,
          { retryable: false },
        )
      if (!document)
        throw new CliError("invalid_response", "Linear answered with no document; look before writing again")
      renderAnswer(this, outputFor(this), itemOf(snakeKeys({ operation_id, document })))
    })
  }
  const text = "its text as Markdown; - reads it from stdin"
  const project = "the project it belongs to, by its id, name or a part only it has"
  return [
    command("create", "make a Linear document in a project; the answer has its url", [
      `${IDENTITY.command} work documents create --title "Example: upgrade notes" --project "Billing revamp" --text "# Notes"`,
    ])
      .requiredOption("--title <title>", "the document's title")
      .requiredOption("--project <project>", project)
      .option("--text <text>", text),
    command("update", "change a Linear document; --text replaces its whole text", [
      `${IDENTITY.command} work documents update 00000000-0000-4000-8000-000000000000 --title "Example: new title"`,
    ])
      .option("--title <title>", "the document's title")
      .option("--project <project>", project)
      .option("--text <text>", text),
  ]
}
