import type { AstNode, Rule } from "../types.ts"
import { isIndexedAccessType, isLiteral, isLiteralType, isTypeReference } from "../types.ts"

const isFieldType = (type: AstNode): boolean => {
  return (
    isIndexedAccessType(type) &&
    isTypeReference(type.objectType) &&
    type.objectType.typeArguments == null &&
    isLiteralType(type.indexType) &&
    isLiteral(type.indexType.literal) &&
    typeof type.indexType.literal.value === "string"
  )
}

export const noFieldTypeAlias: Rule<"fieldTypeAlias"> = {
  meta: {
    type: "suggestion",
    docs: { description: "A field type is referenced directly, not renamed by a local alias." },
    messages: {
      fieldTypeAlias:
        'Write the field type directly (`User["timezone"]`), not through a local alias that only renames it.',
    },
    schema: [],
  },
  create: (context) => {
    return {
      TSTypeAliasDeclaration: (node) => {
        const isExported = node.parent?.type === "ExportNamedDeclaration"
        if (!isExported && node.typeParameters == null && isFieldType(node.typeAnnotation)) {
          context.report({ node, messageId: "fieldTypeAlias" })
        }
      },
    }
  },
}
