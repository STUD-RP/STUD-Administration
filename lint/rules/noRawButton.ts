import type { Rule } from "../types.ts"
import { isJSXIdentifier } from "../types.ts"

export const noRawButton: Rule<"noRawButton"> = {
  meta: {
    type: "suggestion",
    docs: { description: "Feature code renders `Button`, never a raw `<button>`." },
    messages: {
      noRawButton:
        "Render `Button` instead of a raw `<button>`, so every button shares the Button design, focus outline and ripple. Raw `<button>` belongs in `Design/` primitives only.",
    },
    schema: [],
  },
  create: (context) => {
    return {
      JSXOpeningElement: (node) => {
        if (isJSXIdentifier(node.name) && node.name.name === "button") {
          context.report({ node, messageId: "noRawButton" })
        }
      },
    }
  },
}
