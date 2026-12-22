import { expect } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import { AuthSignInUI } from "./AuthSignInUI.tsx"

const SIGN_IN_URL = "/server/auth/sign-in?callback=%2Fuser%2Fusers"

const meta = preview.meta({
  title: "Auth/AuthSignInUI",
  component: AuthSignInUI,
  args: { signInURL: SIGN_IN_URL, hasFailed: false },
})
export default meta

export const SignIn = meta.story({})

SignIn.test("should link to the sign-in", async ({ canvas }) => {
  // Arrange - Given
  const name = "Se connecter"

  // Act - When
  const output = await canvas.findByRole("link", { name })

  // Assert - Then
  const expected = SIGN_IN_URL
  await expect(output).toHaveAttribute("href", expected)
  await expect(canvas.queryByRole("alert")).toBeNull()
})

export const Failed = meta.story({ args: { hasFailed: true } })

Failed.test(
  "should tell that the sign-in did not complete, and let the person try again",
  async ({ canvas }) => {
    // Arrange - Given
    const expected = "La connexion n'a pas abouti. Veuillez réessayer."

    // Act - When
    const output = await canvas.findByRole("alert")

    // Assert - Then
    await expect(output).toHaveTextContent(expected)
    await expect(await canvas.findByRole("link", { name: "Se connecter" })).toBeVisible()
  },
)
