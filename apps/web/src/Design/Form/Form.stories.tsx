import { Mail } from "lucide-react"
import { expect, fn } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { FormCheckbox } from "./FormCheckbox.tsx"
import { FormField, FormFieldError, FormFieldLabel } from "./FormField.tsx"
import { FormInput } from "./FormInput.tsx"
import { FormInputGroup, FormInputGroupAddon, FormInputGroupInput } from "./FormInputGroup.tsx"
import { FormInputPassword } from "./FormInputPassword.tsx"

const meta = preview.meta({
  title: "Design/Form",
})
export default meta

export const Input = meta.story({
  render: () => {
    return (
      <FormField>
        <FormFieldLabel htmlFor="name">Name</FormFieldLabel>
        <FormInput id="name" placeholder="Name" />
      </FormField>
    )
  },
})
Input.test("should link the label to the input", async ({ canvas, userEvent }) => {
  // Arrange - Given
  const input = await canvas.findByLabelText("Name")

  // Act - When
  await userEvent.type(input, "Théo")

  // Assert - Then
  const expected = "Théo"
  await expect(input).toHaveValue(expected)
})

export const InputGroup = meta.story({
  render: () => {
    return (
      <FormField>
        <FormFieldLabel htmlFor="email">Email</FormFieldLabel>
        <FormInputGroup>
          <FormInputGroupAddon>
            <Mail />
          </FormInputGroupAddon>
          <FormInputGroupInput id="email" type="email" placeholder="Email" />
        </FormInputGroup>
      </FormField>
    )
  },
})

export const Password = meta.story({
  render: () => {
    return (
      <FormField>
        <FormFieldLabel htmlFor="password">Password</FormFieldLabel>
        <FormInputPassword id="password" defaultValue="secret-password" />
      </FormField>
    )
  },
})
Password.test("should reveal the password when toggled", async ({ canvas, userEvent }) => {
  // Arrange - Given
  const input = await canvas.findByLabelText("Password")
  const toggle = await canvas.findByRole("button", { name: "Afficher le mot de passe" })

  // Act - When
  await userEvent.click(toggle)

  // Assert - Then
  const expected = "text"
  await expect(input).toHaveAttribute("type", expected)
  await expect(await canvas.findByRole("button", { name: "Masquer le mot de passe" })).toBeVisible()
})

export const Invalid = meta.story({
  render: () => {
    return (
      <FormField data-invalid>
        <FormFieldLabel htmlFor="invalid-email">Email</FormFieldLabel>
        <FormInput id="invalid-email" aria-invalid defaultValue="not-an-email" />
        <FormFieldError errors={["Invalid email.", { message: "Invalid email." }, undefined]} />
      </FormField>
    )
  },
})
Invalid.test("should show each error message once", async ({ canvas }) => {
  // Arrange - Given
  const alert = await canvas.findByRole("alert")

  // Act - When
  const output = alert.textContent

  // Assert - Then
  const expected = "Invalid email."
  await expect(output).toBe(expected)
})

export const ReadOnlyInput = meta.story({
  render: () => {
    return (
      <div className="flex w-72 flex-col gap-4">
        <FormField>
          <FormFieldLabel htmlFor="editable">Editable</FormFieldLabel>
          <FormInput id="editable" defaultValue="Bureau des étudiants" />
        </FormField>
        <FormField>
          <FormFieldLabel htmlFor="read-only">Read-only</FormFieldLabel>
          <FormInput id="read-only" defaultValue="Bureau des étudiants" readOnly />
        </FormField>
      </div>
    )
  },
})
ReadOnlyInput.test(
  "should show a darker dashed border when read-only, keeping the background and text color of an editable input",
  async ({ canvas }) => {
    // Arrange - Given
    const editableInput = await canvas.findByRole("textbox", { name: "Editable" })
    const readOnlyInput = await canvas.findByRole("textbox", { name: "Read-only" })

    // Act - When
    const output = getComputedStyle(readOnlyInput)

    // Assert - Then
    const editable = getComputedStyle(editableInput)
    await expect(output.borderStyle).toBe("dashed")
    await expect(output.borderColor).not.toBe(editable.borderColor)
    await expect(output.backgroundColor).toBe(editable.backgroundColor)
    await expect(output.color).toBe(editable.color)
  },
)

export const Checkbox = meta.story({
  args: { onCheckedChange: fn() },
  render: (args) => {
    return (
      <FormCheckbox aria-label="Sélectionner la ligne" onCheckedChange={args.onCheckedChange} />
    )
  },
})
Checkbox.test("should ask to be checked when clicked", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  const checkbox = await canvas.findByRole("checkbox", { name: "Sélectionner la ligne" })

  // Act - When
  await userEvent.click(checkbox)

  // Assert - Then
  await expect(checkbox).not.toBeChecked()
  await expect(args.onCheckedChange).toHaveBeenCalledWith(true)
})

export const CheckboxChecked = meta.story({
  render: () => {
    return <FormCheckbox aria-label="Sélectionner la ligne" checked />
  },
})
