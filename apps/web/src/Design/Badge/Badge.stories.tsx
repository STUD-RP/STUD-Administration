import { ShieldCheck } from "lucide-react"
import { expect } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { Badge as BadgeComponent, BadgeHeadingContext } from "./Badge.tsx"

const meta = preview.meta({
  title: "Design/Badge",
  component: BadgeComponent,
  args: {
    children: "Super administrateur",
    variant: "primary",
  },
})
export default meta

export const Badge = meta.story({})
Badge.test("should render its label", async ({ canvas }) => {
  // Act - When
  const output = await canvas.findByText("Super administrateur")

  // Assert - Then
  await expect(output).toBeVisible()
})

export const Variants = meta.story({
  render: () => {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <BadgeComponent variant="neutral">Neutral</BadgeComponent>
        <BadgeComponent variant="primary">Primary</BadgeComponent>
        <BadgeComponent variant="info">Info</BadgeComponent>
        <BadgeComponent variant="success">Success</BadgeComponent>
        <BadgeComponent variant="warning">Warning</BadgeComponent>
        <BadgeComponent variant="danger">Danger</BadgeComponent>
      </div>
    )
  },
})

export const WithLeftIcon = meta.story({
  args: { leftIcon: <ShieldCheck role="img" aria-label="Accès complet" className="size-3.5" /> },
})
WithLeftIcon.test("should render its icon before its label", async ({ canvas }) => {
  // Arrange - Given
  const icon = await canvas.findByRole("img", { name: "Accès complet" })
  const label = await canvas.findByText("Super administrateur")

  // Act - When
  const output = icon.compareDocumentPosition(label)

  // Assert - Then
  const expected = Node.DOCUMENT_POSITION_FOLLOWING
  await expect(output).toBe(expected)
})

export const InsideGroupHeader = meta.story({
  args: { leftIcon: <ShieldCheck role="img" aria-label="Accès complet" className="size-3.5" /> },
  decorators: [
    (Story) => {
      return (
        <BadgeHeadingContext value>
          <Story />
        </BadgeHeadingContext>
      )
    },
  ],
})
InsideGroupHeader.test(
  "should render as plain heading text with its icon, without the look of a badge",
  async ({ canvas }) => {
    // Arrange - Given
    const label = await canvas.findByText("Super administrateur")
    const badge = label.parentElement as HTMLElement

    // Act - When
    const output = {
      backgroundColor: getComputedStyle(badge).backgroundColor,
      fontSize: getComputedStyle(badge).fontSize,
      borderRadius: getComputedStyle(badge).borderRadius,
    }

    // Assert - Then
    const expected = { backgroundColor: "rgba(0, 0, 0, 0)", fontSize: "16px", borderRadius: "0px" }
    await expect(output).toEqual(expected)
    await expect(await canvas.findByRole("img", { name: "Accès complet" })).toBeVisible()
  },
)
