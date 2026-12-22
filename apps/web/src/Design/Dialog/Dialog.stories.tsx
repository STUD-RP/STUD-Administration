import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { Button } from "../Button/Button.tsx"
import {
  DialogClose,
  Dialog as DialogComponent,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./Dialog.tsx"
import { DialogConfirmContent } from "./DialogConfirmContent.tsx"

const meta = preview.meta({
  title: "Design/Dialog",
  args: { onConfirm: fn() },
})
export default meta

export const Dialog = meta.story({
  render: () => {
    return (
      <DialogComponent open>
        <DialogTrigger asChild>
          <Button className="my-6">Open modal</Button>
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
            <DialogDescription>Make changes to your profile here.</DialogDescription>
          </DialogHeader>

          <p>Test</p>

          <div className="flex items-center justify-center gap-4">
            <Button className="min-w-24">Save</Button>

            <DialogClose asChild>
              <Button className="min-w-24" variant="subtle">
                Cancel
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </DialogComponent>
    )
  },
})

export const DialogConfirm = meta.story({
  render: (args) => {
    return (
      <DialogComponent>
        <DialogTrigger asChild>
          <Button>Supprimer le compte</Button>
        </DialogTrigger>
        <DialogConfirmContent onConfirm={args.onConfirm} />
      </DialogComponent>
    )
  },
})
DialogConfirm.test(
  "should confirm from the opened dialog",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button", { name: "Supprimer le compte" })
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(trigger)
    const dialog = within(await body.findByRole("dialog", { name: "Supprimer" }))

    // Act - When
    await userEvent.click(await dialog.findByRole("button", { name: "Supprimer" }))

    // Assert - Then
    await expect(args.onConfirm).toHaveBeenCalledTimes(1)
  },
)
DialogConfirm.test(
  "should offer to cancel before confirming",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button", { name: "Supprimer le compte" })
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(trigger)
    const dialog = within(await body.findByRole("dialog", { name: "Supprimer" }))

    // Act - When
    const output = await dialog.findAllByRole("button")

    // Assert - Then
    const [cancelButton, confirmButton] = output
    await expect(output).toHaveLength(2)
    await expect(cancelButton).toHaveAccessibleName("Annuler")
    await expect(confirmButton).toHaveAccessibleName("Supprimer")
  },
)
DialogConfirm.test(
  "should close without confirming when cancelled",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button", { name: "Supprimer le compte" })
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(trigger)
    const dialog = await body.findByRole("dialog", { name: "Supprimer" })

    // Act - When
    await userEvent.click(await within(dialog).findByRole("button", { name: "Annuler" }))

    // Assert - Then
    await waitFor(async () => {
      await expect(dialog).not.toBeInTheDocument()
    })
    await expect(args.onConfirm).not.toHaveBeenCalled()
  },
)

export const DialogConfirmWarning = meta.story({
  render: () => {
    return (
      <DialogComponent open>
        <DialogConfirmContent
          title="Room conflict"
          areYouSureText="A session in the same room and at the same time already exists."
          confirmText="Save"
          variant="warning"
          isReversible
        />
      </DialogComponent>
    )
  },
})
