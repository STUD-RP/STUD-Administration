import { defineMain } from "@storybook/tanstack-react/node"
import type { PluginOption } from "vite"

const getIsNitroPlugin = (plugin: PluginOption): boolean => {
  if (Array.isArray(plugin)) {
    return plugin.some((nestedPlugin) => {
      return getIsNitroPlugin(nestedPlugin)
    })
  }
  return (
    typeof plugin === "object" &&
    plugin !== null &&
    "name" in plugin &&
    plugin.name.startsWith("nitro")
  )
}

export default defineMain({
  framework: "@storybook/tanstack-react",
  stories: ["../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-vitest", "@storybook/addon-docs"],
  features: {
    experimentalTestSyntax: true,
    docgenServer: false,
  },
  core: {
    disableTelemetry: true,
  },
  viteFinal: (configuration) => {
    configuration.plugins = configuration.plugins?.filter((plugin) => {
      return !getIsNitroPlugin(plugin)
    })
    return configuration
  },
})
