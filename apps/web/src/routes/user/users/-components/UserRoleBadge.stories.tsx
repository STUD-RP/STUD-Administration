import { expect } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { UserRoleBadge } from "./UserRoleBadge.tsx"

const meta = preview.meta({
  title: "User/UserRoleBadge",
  component: UserRoleBadge,
})
export default meta

export const SuperAdministrator = meta.story({
  args: { role: "superAdministrator" },
})

SuperAdministrator.test("should name the super administrator role", async ({ canvas }) => {
  // Arrange - Given
  const label = "Super administrateur"

  // Act - When
  const output = await canvas.findByText(label)

  // Assert - Then
  await expect(output).toBeVisible()
})

export const AssociationAdministrator = meta.story({
  args: { role: "associationAdministrator" },
})

AssociationAdministrator.test(
  "should name the association administrator role",
  async ({ canvas }) => {
    // Arrange - Given
    const label = "Administrateur d'association"

    // Act - When
    const output = await canvas.findByText(label)

    // Assert - Then
    await expect(output).toBeVisible()
  },
)
