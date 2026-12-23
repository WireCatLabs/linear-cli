import { defineReasons } from "@wirecat/cli-base/standards"

/** linear's own reasons; the shared ones (`session.missing`, `offline.refused`, `provider.*`) are cli-core's and cli-base's. */
export const REASONS = defineReasons([
  {
    reason: "source.no-list",
    code: "invalid_response",
    message: "Linear's answer does not hold the list it was asked for",
    details: [],
  },
  {
    reason: "source.text-limit",
    code: "validation_error",
    message: "the document is longer than the text the store keeps",
    details: [],
  },
])
