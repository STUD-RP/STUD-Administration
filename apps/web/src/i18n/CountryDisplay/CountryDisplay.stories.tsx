import { CountryDisplay as CountryDisplayComponent } from "./CountryDisplay.tsx"
import { preview } from "../../../.storybook/preview.tsx"
import { expect } from "storybook/test"

const meta = preview.meta({
  title: "i18n/CountryDisplay",
  component: CountryDisplayComponent,
})
export default meta

export const CountryDisplay = meta.story({
  args: {
    countryISO: "FR",
  },
})

CountryDisplay.test("should show the name of the country in the locale", async ({ canvas }) => {
  // Arrange - Given
  const expected = "France"

  // Act - When
  const output = await canvas.findByText(expected)

  // Assert - Then
  await expect(output).toBeVisible()
})
