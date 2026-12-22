import { expect } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import { AssociationStatusBadge } from "./AssociationStatusBadge.tsx"

const meta = preview.meta({
  title: "Association/AssociationStatusBadge",
  component: AssociationStatusBadge,
})
export default meta

export const Active = meta.story({
  args: { status: "active" },
})

Active.test("should name the active status", async ({ canvas }) => {
  // Arrange - Given
  const label = "Active"

  // Act - When
  const output = await canvas.findByText(label)

  // Assert - Then
  await expect(output).toBeVisible()
})

export const Suspended = meta.story({
  args: { status: "suspended" },
})

Suspended.test("should name the suspended status", async ({ canvas }) => {
  // Arrange - Given
  const label = "Suspendue"

  // Act - When
  const output = await canvas.findByText(label)

  // Assert - Then
  await expect(output).toBeVisible()
})
