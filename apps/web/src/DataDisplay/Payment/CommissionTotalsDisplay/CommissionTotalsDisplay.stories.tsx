import { COMMISSION_SUMMARY_MOCK } from "@repo/models/mock/Payment"
import { expect } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import { CommissionTotalsDisplay } from "./CommissionTotalsDisplay.tsx"

const meta = preview.meta({
  title: "Payment/CommissionTotalsDisplay",
  component: CommissionTotalsDisplay,
  args: { totals: COMMISSION_SUMMARY_MOCK },
})
export default meta

export const Associations = meta.story({})

Associations.test(
  "should show the transactions, the volume, the commissions and the hosting fee due",
  async ({ canvas }) => {
    // Arrange - Given
    await canvas.findByText("Transactions")

    // Act - When
    const output = canvas.getAllByRole("definition").map((definition) => {
      return definition.textContent.replaceAll(/\s/gu, " ")
    })

    // Assert - Then
    const expected = ["1 204", "8 412,50 €", "378,56 €", "0,00 €"]
    await expect(output).toEqual(expected)
  },
)

export const Association = meta.story({
  args: { hostingFee: COMMISSION_SUMMARY_MOCK.hostingFee },
})

Association.test(
  "should recall the hosting fee of the association next to what it owes",
  async ({ canvas }) => {
    // Arrange - Given
    const text = "100,00 €"

    // Act - When
    const output = await canvas.findByText(text)

    // Assert - Then
    await expect(output).toBeVisible()
  },
)

export const Loading = meta.story({ args: { totals: undefined } })
