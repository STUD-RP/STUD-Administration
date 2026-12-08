import fs from "node:fs"
import path from "node:path"
import type { Rule } from "../types.ts"

const CRON_IMPORT_SOURCE_REGEX = /^\.\/(?<cronName>[^/]+)\.ts$/u

const getScriptCommand = (cronName: string): string => {
  return `bun ./src/scripts/${cronName}.ts`
}

const getIsScriptRunningCron = (scriptPath: string, cronName: string): boolean => {
  if (!fs.existsSync(scriptPath)) {
    return false
  }
  return fs.readFileSync(scriptPath, "utf-8").includes(`from "../cron/${cronName}.ts"`)
}

const readPackageScripts = (packageJSONPath: string): Record<string, string> => {
  const packageJSON = JSON.parse(fs.readFileSync(packageJSONPath, "utf-8")) as {
    scripts?: Record<string, string>
  }
  return packageJSON.scripts ?? {}
}

export const cronScript: Rule<"scriptMissing" | "packageScriptMissing"> = {
  meta: {
    type: "problem",
    docs: {
      description: "Every cron job has a script of the same name, runnable from `package.json`.",
    },
    messages: {
      scriptMissing:
        "`cron/{{cronName}}.ts` has no script. Add `scripts/{{cronName}}.ts` that runs it.",
      packageScriptMissing:
        '`package.json` has no `"{{cronName}}": "{{scriptCommand}}"` script for `cron/{{cronName}}.ts`.',
    },
    schema: [],
  },
  create: (context) => {
    const cronDirectory = path.dirname(context.filename)
    const apiDirectory = path.resolve(cronDirectory, "..", "..")
    const packageScripts = readPackageScripts(path.join(apiDirectory, "package.json"))
    return {
      ImportDeclaration: (node) => {
        if (typeof node.source.value !== "string") {
          return
        }
        const cronName = CRON_IMPORT_SOURCE_REGEX.exec(node.source.value)?.groups?.["cronName"]
        if (cronName == null) {
          return
        }
        const scriptPath = path.join(apiDirectory, "src", "scripts", `${cronName}.ts`)
        if (!getIsScriptRunningCron(scriptPath, cronName)) {
          context.report({ node, messageId: "scriptMissing", data: { cronName } })
        }
        const scriptCommand = getScriptCommand(cronName)
        if (packageScripts[cronName] !== scriptCommand) {
          context.report({
            node,
            messageId: "packageScriptMissing",
            data: { cronName, scriptCommand },
          })
        }
      },
    }
  },
}
