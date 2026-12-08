import type { AstNode, Rule } from "../types.ts"
import { isIdentifier, isMemberExpression, isVariableDeclarator } from "../types.ts"

const BOOLEAN_SCHEMA_NAME = "BooleanZod"

const isZodBooleanCallee = (callee: AstNode): boolean => {
  if (!isMemberExpression(callee) || !isIdentifier(callee.property)) {
    return false
  }
  const { object, property } = callee
  const isZodNamespace = isIdentifier(object) && object.name === "z"
  const isZodCoerceNamespace =
    isMemberExpression(object) && isIdentifier(object.property) && object.property.name === "coerce"
  return (
    (isZodNamespace && (property.name === "boolean" || property.name === "stringbool")) ||
    (isZodCoerceNamespace && property.name === "boolean")
  )
}

const isInBooleanSchemaDefinition = (node: AstNode): boolean => {
  let current = node.parent
  while (current != null) {
    if (isVariableDeclarator(current)) {
      return isIdentifier(current.id) && current.id.name === BOOLEAN_SCHEMA_NAME
    }
    current = current.parent
  }
  return false
}

export const zodBoolean: Rule<"useBooleanZod"> = {
  meta: {
    type: "problem",
    docs: { description: "Booleans are defined with `BooleanZod`, the only boolean schema." },
    messages: {
      useBooleanZod:
        'Use `BooleanZod` (from `@repo/models/Entity`), not `z.boolean()`, `z.coerce.boolean()` or `z.stringbool()`. `z.coerce.boolean()` reads `"false"` as `true`.',
    },
    schema: [],
  },
  create: (context) => {
    return {
      CallExpression: (node) => {
        if (isZodBooleanCallee(node.callee) && !isInBooleanSchemaDefinition(node)) {
          context.report({ node, messageId: "useBooleanZod" })
        }
      },
    }
  },
}
