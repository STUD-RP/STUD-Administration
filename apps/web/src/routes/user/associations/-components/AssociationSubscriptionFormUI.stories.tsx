import type { AssociationSubscription } from "@repo/models/Association"
import { ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import { expect, fn, screen, waitFor } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { AssociationSubscriptionFormUI } from "./AssociationSubscriptionFormUI.tsx"

const STATUS_LABEL = /Statut/u
const COMMISSION_RATE_LABEL = /Commission/u
const HOSTING_FEE_LABEL = /Hébergement annuel/u
const SAVE_LABEL = "Enregistrer"

const SUBSCRIPTION: AssociationSubscription = {
  status: ASSOCIATION_CNAMUS_MOCK.status,
  commissionRate: ASSOCIATION_CNAMUS_MOCK.commissionRate,
  hostingFee: ASSOCIATION_CNAMUS_MOCK.hostingFee,
}

const meta = preview.meta({
  title: "Association/AssociationSubscriptionFormUI",
  component: AssociationSubscriptionFormUI,
  args: {
    subscription: SUBSCRIPTION,
    isReadOnly: false,
    onSave: fn(async () => {
      return true
    }),
  },
})
export default meta

export const Editable = meta.story({})

Editable.test("should suspend the association", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  await userEvent.click(await canvas.findByLabelText(STATUS_LABEL))
  await userEvent.click(await screen.findByRole("option", { name: "Suspendue" }))

  // Act - When
  await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

  // Assert - Then
  const expected: AssociationSubscription = { ...SUBSCRIPTION, status: "suspended" }
  await expect(args.onSave).toHaveBeenCalledWith(expected)
})

Editable.test(
  "should show the commission as a percentage, save it as a ratio, then disable saving",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const commissionRateInput = await canvas.findByLabelText(COMMISSION_RATE_LABEL)
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })
    await expect(commissionRateInput).toHaveValue("4,5")
    await userEvent.clear(commissionRateInput)
    await userEvent.type(commissionRateInput, "3.25")

    // Act - When
    await userEvent.click(saveButton)

    // Assert - Then
    const expected: AssociationSubscription = { ...SUBSCRIPTION, commissionRate: 0.0325 }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
    await waitFor(async () => {
      await expect(saveButton).toBeDisabled()
    })
  },
)

Editable.test(
  "should require the hosting fee, without saving",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.clear(await canvas.findByLabelText(HOSTING_FEE_LABEL))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = "Hébergement annuel est obligatoire."
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

export const ReadOnly = meta.story({ args: { isReadOnly: true } })

ReadOnly.test("should show the subscription without letting it change", async ({ canvas }) => {
  // Arrange - Given
  const statusCombobox = await canvas.findByLabelText(STATUS_LABEL)

  // Act - When
  const output = canvas.queryByRole("button", { name: SAVE_LABEL })

  // Assert - Then
  await expect(output).not.toBeInTheDocument()
  await expect(statusCombobox).toBeDisabled()
  await expect(await canvas.findByLabelText(COMMISSION_RATE_LABEL)).toHaveAttribute("readonly")
  await expect(await canvas.findByLabelText(HOSTING_FEE_LABEL)).toHaveAttribute("readonly")
})
