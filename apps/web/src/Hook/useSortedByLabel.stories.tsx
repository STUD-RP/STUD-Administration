import { expect } from "storybook/test"
import { preview } from "../../.storybook/preview.tsx"
import { useSortedByLabel } from "./useSortedByLabel.ts"

const LABELS = {
  superAdministrator: "Super administrateur",
  associationAdministrator: "Administrateur d'association",
  student: "Étudiant",
  other: "Autre",
} as const
type Value = keyof typeof LABELS

const getLabel = (value: Value): string => {
  return LABELS[value]
}

interface SortedLabelsExampleProps {
  values: readonly Value[]
  valueLast?: Value
}
const SortedLabelsExample: React.FC<SortedLabelsExampleProps> = (props) => {
  const { values, valueLast } = props

  const sortedValues = useSortedByLabel({ values, getLabel, valueLast })

  return (
    <ol>
      {sortedValues.map((value) => {
        return <li key={value}>{getLabel(value)}</li>
      })}
    </ol>
  )
}

const VALUES = ["superAdministrator", "student", "other", "associationAdministrator"] as const

const meta = preview.meta({
  title: "Hook/useSortedByLabel",
  component: SortedLabelsExample,
  args: { values: VALUES },
})
export default meta

export const SortedByLabel = meta.story({})
SortedByLabel.test(
  "should sort the values by their label, an accented letter next to its base letter",
  async ({ canvas }) => {
    // Act - When
    const items = await canvas.findAllByRole("listitem")
    const output = items.map((item) => {
      return item.textContent
    })

    // Assert - Then
    const expected = ["Administrateur d'association", "Autre", "Étudiant", "Super administrateur"]
    await expect(output).toEqual(expected)
  },
)

export const WithLastValue = meta.story({
  args: { valueLast: "other" },
})
WithLastValue.test(
  "should keep the last value at the end, whatever its label",
  async ({ canvas }) => {
    // Act - When
    const items = await canvas.findAllByRole("listitem")
    const output = items.map((item) => {
      return item.textContent
    })

    // Assert - Then
    const expected = ["Administrateur d'association", "Étudiant", "Super administrateur", "Autre"]
    await expect(output).toEqual(expected)
  },
)
