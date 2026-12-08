import type {
  AstNode,
  FunctionNode,
  JSXAttributeNode,
  JSXElementNode,
  JSXOpeningElementNode,
  Rule,
} from "../types.ts"
import {
  isBlockStatement,
  isFunction,
  isIdentifier,
  isJSXAttribute,
  isJSXElement,
  isJSXExpressionContainer,
  isJSXIdentifier,
  isJSXMemberExpression,
  isJSXSpreadAttribute,
  isLiteral,
  isObjectPattern,
  isRestElement,
  isVariableDeclaration,
  isVariableDeclarator,
} from "../types.ts"

const LINK_ELEMENT_NAMES = new Set(["a", "Link"])

const JSX_CHILD_PASSTHROUGH_TYPES = new Set([
  "JSXExpressionContainer",
  "ConditionalExpression",
  "LogicalExpression",
])

const PROPS_FORWARDING_COMPONENT_NAME = /^Slot|Trigger$/u

const COMPONENT_NAME = /^[A-Z]/u

const getAttribute = (
  node: JSXOpeningElementNode,
  attributeName: string,
): JSXAttributeNode | null => {
  for (const attribute of node.attributes) {
    if (
      isJSXAttribute(attribute) &&
      isJSXIdentifier(attribute.name) &&
      attribute.name.name === attributeName
    ) {
      return attribute
    }
  }
  return null
}

const isFalseLiteral = (attribute: JSXAttributeNode): boolean => {
  const { value } = attribute
  return (
    value != null &&
    isJSXExpressionContainer(value) &&
    isLiteral(value.expression) &&
    value.expression.value === false
  )
}

const getElementName = (name: AstNode): string => {
  if (isJSXIdentifier(name)) {
    return name.name
  }
  if (isJSXMemberExpression(name)) {
    return `${getElementName(name.object)}.${name.property.name}`
  }
  return ""
}

const isStylingAsChildParent = (node: JSXOpeningElementNode): boolean => {
  const asChildAttribute = getAttribute(node, "asChild")
  if (asChildAttribute == null || isFalseLiteral(asChildAttribute)) {
    return false
  }
  return !PROPS_FORWARDING_COMPONENT_NAME.test(getElementName(node.name))
}

const getParentJSXElement = (element: AstNode): JSXElementNode | null => {
  let ancestor = element.parent
  while (ancestor != null && JSX_CHILD_PASSTHROUGH_TYPES.has(ancestor.type)) {
    ancestor = ancestor.parent
  }
  return ancestor != null && isJSXElement(ancestor) ? ancestor : null
}

const getEnclosingFunction = (node: AstNode): FunctionNode | null => {
  let ancestor = node.parent
  while (ancestor != null && !isFunction(ancestor)) {
    ancestor = ancestor.parent
  }
  return ancestor
}

const getFunctionName = (node: FunctionNode): string | null => {
  if (node.id != null) {
    return node.id.name
  }
  if (node.parent != null && isVariableDeclarator(node.parent) && isIdentifier(node.parent.id)) {
    return node.parent.id.name
  }
  return null
}

const getRestElementNames = (pattern: AstNode): string[] => {
  if (!isObjectPattern(pattern)) {
    return []
  }
  return pattern.properties.flatMap((property) => {
    return isRestElement(property) && isIdentifier(property.argument)
      ? [property.argument.name]
      : []
  })
}

const getPropsRestNames = (component: FunctionNode, propsName: string): string[] => {
  if (component.body == null || !isBlockStatement(component.body)) {
    return []
  }
  return component.body.body.filter(isVariableDeclaration).flatMap((statement) => {
    return statement.declarations.flatMap((declarator) => {
      const isPropsDestructuring =
        declarator.init != null &&
        isIdentifier(declarator.init) &&
        declarator.init.name === propsName
      return isPropsDestructuring ? getRestElementNames(declarator.id) : []
    })
  })
}

const getForwardedPropsNames = (component: FunctionNode): Set<string> => {
  const [propsParameter] = component.params
  if (propsParameter == null) {
    return new Set()
  }
  if (!isIdentifier(propsParameter)) {
    return new Set(getRestElementNames(propsParameter))
  }
  return new Set([propsParameter.name, ...getPropsRestNames(component, propsParameter.name)])
}

const isForwardingLinkWrapper = (node: JSXOpeningElementNode): boolean => {
  const component = getEnclosingFunction(node)
  if (component == null || !COMPONENT_NAME.test(getFunctionName(component) ?? "")) {
    return false
  }
  const forwardedPropsNames = getForwardedPropsNames(component)
  return node.attributes.some((attribute) => {
    return (
      isJSXSpreadAttribute(attribute) &&
      isIdentifier(attribute.argument) &&
      forwardedPropsNames.has(attribute.argument.name)
    )
  })
}

export const linkAsChild: Rule<"linkAsChild" | "linkClassName"> = {
  meta: {
    type: "suggestion",
    docs: { description: "Every `<a>` and `<Link>` is the child of an `asChild` component." },
    messages: {
      linkAsChild:
        "Wrap `<{{name}}>` in `<Button asChild>` (or another `asChild` component such as `DropdownMenuItem`), so every link shares the Button design, focus outline and ripple. A `*Trigger` or `Slot` only forwards props, so it does not count.",
      linkClassName:
        "Move the `className` of `<{{name}}>` onto its `asChild` parent. `Button` replaces the `className` of its child, so these classes never reach the link.",
    },
    schema: [],
  },
  create: (context) => {
    return {
      JSXOpeningElement: (node) => {
        if (
          !isJSXIdentifier(node.name) ||
          !LINK_ELEMENT_NAMES.has(node.name.name) ||
          node.parent == null
        ) {
          return
        }
        const data = { name: node.name.name }
        const classNameAttribute = getAttribute(node, "className")
        const parentElement = getParentJSXElement(node.parent)
        if (parentElement != null && isStylingAsChildParent(parentElement.openingElement)) {
          if (classNameAttribute != null) {
            context.report({ node: classNameAttribute, messageId: "linkClassName", data })
          }
          return
        }
        if (classNameAttribute == null && isForwardingLinkWrapper(node)) {
          return
        }
        context.report({ node, messageId: "linkAsChild", data })
      },
    }
  },
}
