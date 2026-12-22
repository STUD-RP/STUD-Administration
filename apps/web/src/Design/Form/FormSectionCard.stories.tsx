import { MapPin, User } from "lucide-react"
import { expect } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { FormField, FormFieldLabel } from "./FormField.tsx"
import { FormInput } from "./FormInput.tsx"
import { FormSectionCard as FormSectionCardComponent, FormSectionRow } from "./FormSectionCard.tsx"

const meta = preview.meta({
  title: "Design/Form/FormSectionCard",
  component: FormSectionCardComponent,
})
export default meta

export const FormSectionCard = meta.story({
  args: {
    title: "General information",
    icon: <User size={18} />,
    children: (
      <FormSectionRow>
        <FormField>
          <FormFieldLabel htmlFor="displayName">Name</FormFieldLabel>
          <FormInput id="displayName" type="text" defaultValue="Camille MARTIN" />
        </FormField>

        <FormField>
          <FormFieldLabel htmlFor="email">Email</FormFieldLabel>
          <FormInput id="email" type="email" defaultValue="camille.martin@example.com" />
        </FormField>

        <FormField>
          <FormFieldLabel htmlFor="city">City</FormFieldLabel>
          <FormInput id="city" type="text" defaultValue="Strasbourg" />
        </FormField>
      </FormSectionRow>
    ),
  },
})

FormSectionCard.test("should name the section with a heading", async ({ canvas }) => {
  // Arrange - Given
  const expected = "General information"

  // Act - When
  const output = await canvas.findByRole("heading", { name: expected })

  // Assert - Then
  await expect(output).toBeInTheDocument()
})

export const RowSplitInTwo = meta.story({
  args: {
    title: "Address",
    icon: <MapPin size={18} />,
    children: (
      <FormSectionRow className="lg:grid-cols-2">
        <FormField>
          <FormFieldLabel htmlFor="address">Address</FormFieldLabel>
          <FormInput id="address" type="text" />
        </FormField>

        <FormField>
          <FormFieldLabel htmlFor="zipCode">Zip code</FormFieldLabel>
          <FormInput id="zipCode" type="text" />
        </FormField>
      </FormSectionRow>
    ),
  },
})
