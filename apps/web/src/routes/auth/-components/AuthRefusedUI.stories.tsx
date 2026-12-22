import { expect } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import { AuthRefusedUI } from "./AuthRefusedUI.tsx"

const ACCOUNT_SWITCH_URL = "https://account.example.com/logout"

const meta = preview.meta({
  title: "Auth/AuthRefusedUI",
  component: AuthRefusedUI,
  args: { accountSwitchURL: ACCOUNT_SWITCH_URL },
})
export default meta

export const Refused = meta.story({})

Refused.test(
  "should tell why the account is refused, and let the person switch account",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "Changer de compte"

    // Act - When
    const output = await canvas.findByRole("link", { name })

    // Assert - Then
    const expected = ACCOUNT_SWITCH_URL
    await expect(output).toHaveAttribute("href", expected)
    await expect(
      await canvas.findByText("Ce compte n'administre aucune association."),
    ).toBeVisible()
  },
)
