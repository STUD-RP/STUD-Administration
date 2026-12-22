import { expect } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { PercentDisplay } from "./PercentDisplay.tsx"

const meta = preview.meta({
  title: "i18n/PercentDisplay",
  component: PercentDisplay,
})
export default meta

export const Default = meta.story({
  args: { ratio: 0.2 },
})

Default.test("should render the ratio as a percentage", async ({ canvas }) => {
  // Arrange - Given
  const expected = "20 %"

  // Act - When
  const output = await canvas.findByText(expected)

  // Assert - Then
  await expect(output).toBeVisible()
})

export const WithDecimals = meta.story({
  args: { ratio: 0.045 },
})

WithDecimals.test("should keep the decimals of the percentage", async ({ canvas }) => {
  // Arrange - Given
  const expected = "4,5 %"

  // Act - When
  const output = await canvas.findByText(expected)

  // Assert - Then
  await expect(output).toBeVisible()
})
