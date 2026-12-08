import type { AstNode, Rule } from "../types.ts"
import { isCallExpression, isIdentifier, isMemberExpression } from "../types.ts"

const WRITE_QUERY_STARTS = new Set(["insertInto", "updateTable", "deleteFrom", "mergeInto"])

const getChainMethodNames = (node: AstNode): string[] => {
  const methodNames: string[] = []
  let current: AstNode = node
  while (isCallExpression(current) && isMemberExpression(current.callee)) {
    if (isIdentifier(current.callee.property)) {
      methodNames.push(current.callee.property.name)
    }
    current = current.callee.object
  }
  return methodNames
}

export const kyselyWriteTakeFirstOrThrow: Rule<"writeWithoutReturning"> = {
  meta: {
    type: "problem",
    docs: {
      description:
        "An insert, update, delete or merge without `returning` resolves to a result even when no row matched, so `executeTakeFirstOrThrow()` never throws.",
    },
    messages: {
      writeWithoutReturning:
        "This `executeTakeFirstOrThrow()` never throws, because an insert, update, delete or merge without `returning` always resolves. Use `executeTakeFirst()`, or add `returning(...)` to read which rows changed.",
    },
    schema: [],
  },
  create: (context) => {
    return {
      CallExpression: (node) => {
        if (
          !isMemberExpression(node.callee) ||
          !isIdentifier(node.callee.property) ||
          node.callee.property.name !== "executeTakeFirstOrThrow"
        ) {
          return
        }
        const methodNames = getChainMethodNames(node.callee.object)
        const isWriteQuery = methodNames.some((methodName) => {
          return WRITE_QUERY_STARTS.has(methodName)
        })
        const isReturningRows = methodNames.some((methodName) => {
          return methodName.startsWith("returning")
        })
        if (isWriteQuery && !isReturningRows) {
          context.report({ node: node.callee.property, messageId: "writeWithoutReturning" })
        }
      },
    }
  },
}
