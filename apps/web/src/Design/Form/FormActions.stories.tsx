import { expect, fn } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { FormActions as FormActionsComponent } from "./FormActions.tsx"

const meta = preview.meta({
  title: "Design/Form/FormActions",
  component: FormActionsComponent,
})
export default meta

export const FormActions = meta.story({
  args: {
    isChanged: true,
    isSubmitting: false,
    onCancel: fn(),
  },
})

FormActions.test("should cancel the changes", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  const cancelButton = await canvas.findByRole("button", { name: "Annuler" })

  // Act - When
  await userEvent.click(cancelButton)

  // Assert - Then
  await expect(args.onCancel).toHaveBeenCalled()
})

/** Nothing to save or cancel until the form changes. */
export const Unchanged = meta.story({
  args: {
    isChanged: false,
    isSubmitting: false,
    onCancel: fn(),
  },
})

Unchanged.test("should disable saving and cancelling", async ({ canvas }) => {
  // Arrange - Given
  const expected = [true, true]

  // Act - When
  const output = await Promise.all(
    ["Enregistrer", "Annuler"].map(async (name) => {
      const button = await canvas.findByRole("button", { name })
      return button.hasAttribute("disabled")
    }),
  )

  // Assert - Then
  await expect(output).toEqual(expected)
})

export const Submitting = meta.story({
  args: {
    isChanged: true,
    isSubmitting: true,
    onCancel: fn(),
  },
})
