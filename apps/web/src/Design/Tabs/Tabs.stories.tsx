import { expect, fn } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import type { TabsHelperTab } from "./Tabs.tsx"
import { TabsHelper } from "./Tabs.tsx"

type Tab = "general" | "associations"

const TABS: Array<TabsHelperTab<Tab>> = [
  { id: "general", label: "General", content: <p>General information of the user.</p> },
  { id: "associations", label: "Associations", content: <p>Associations of the user.</p> },
]

const meta = preview.meta({
  title: "Design/Tabs",
})
export default meta

export const Tabs = meta.story({
  args: {
    onTabChange: fn(),
  },
  render: (args) => {
    return (
      <TabsHelper
        tabs={TABS}
        defaultTab="general"
        currentTab="general"
        onTabChange={args.onTabChange}
      />
    )
  },
})

Tabs.test("should show the content of the current tab", async ({ canvas }) => {
  // Arrange - Given
  const expected = "General information of the user."

  // Act - When
  const output = await canvas.findByText(expected)

  // Assert - Then
  await expect(output).toBeInTheDocument()
  await expect(canvas.queryByText("Associations of the user.")).toBeNull()
})

Tabs.test("should ask to show the clicked tab", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  const associationsTab = await canvas.findByRole("tab", { name: "Associations" })

  // Act - When
  await userEvent.click(associationsTab)

  // Assert - Then
  const expected = "associations"
  await expect(args.onTabChange).toHaveBeenCalledWith(expected)
})

/** The tab of the URL is the one shown, so it can be linked to and survives a reload. */
export const TabFromURL = meta.story({
  render: () => {
    return (
      <TabsHelper tabs={TABS} defaultTab="general" currentTab="associations" onTabChange={fn()} />
    )
  },
})

TabFromURL.test("should show the tab of the URL", async ({ canvas }) => {
  // Arrange - Given
  const expected = "Associations of the user."

  // Act - When
  const output = await canvas.findByText(expected)

  // Assert - Then
  await expect(output).toBeInTheDocument()
})

/** A `?tab=` matching no tab falls back to the default one. */
export const TabUnknown = meta.story({
  render: () => {
    return (
      <TabsHelper
        tabs={TABS}
        defaultTab="general"
        currentTab={"unknown" as Tab}
        onTabChange={fn()}
      />
    )
  },
})

TabUnknown.test("should fall back to the default tab", async ({ canvas }) => {
  // Arrange - Given
  const expected = "General information of the user."

  // Act - When
  const output = await canvas.findByText(expected)

  // Assert - Then
  await expect(output).toBeInTheDocument()
})
