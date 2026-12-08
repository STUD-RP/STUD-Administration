import { useState } from "react"
import { expect } from "storybook/test"
import { preview } from "../../.storybook/preview.tsx"
import { Button } from "../Design/Button/Button.tsx"
import { FormField, FormFieldLabel } from "../Design/Form/FormField.tsx"
import { FormInput } from "../Design/Form/FormInput.tsx"
import { useDebounce } from "./useDebounce.ts"

interface DebouncedQueryExampleProps {
  delayMs?: number
}
const DebouncedQueryExample: React.FC<DebouncedQueryExampleProps> = (props) => {
  const { delayMs } = props
  const [query, setQuery] = useState("")

  const { value: debouncedQuery, flush } = useDebounce({ value: query, delayMs })

  return (
    <div className="flex flex-col items-start gap-2">
      <FormField>
        <FormFieldLabel htmlFor="query">Recherche</FormFieldLabel>
        <FormInput
          id="query"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
          }}
        />
      </FormField>
      <output aria-label="Recherche envoyée">{debouncedQuery}</output>
      <Button onClick={flush}>Envoyer maintenant</Button>
    </div>
  )
}

const meta = preview.meta({
  title: "Hook/useDebounce",
  component: DebouncedQueryExample,
})
export default meta

export const Debounce = meta.story({})
Debounce.test(
  "should hold the typed value back, then let it through once the delay has passed",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const input = await canvas.findByLabelText("Recherche")
    const output = await canvas.findByRole("status", { name: "Recherche envoyée" })

    // Act - When
    await userEvent.type(input, "théo")

    // Assert - Then
    await expect(output).toBeEmptyDOMElement()
    await expect(await canvas.findByText("théo")).toBe(output)
  },
)

export const Flush = meta.story({
  args: { delayMs: 60_000 },
})
Flush.test(
  "should let the typed value through at once when flushed",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const input = await canvas.findByLabelText("Recherche")
    await userEvent.type(input, "théo")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: "Envoyer maintenant" }))

    // Assert - Then
    const output = await canvas.findByRole("status", { name: "Recherche envoyée" })
    await expect(output).toHaveTextContent("théo")
  },
)
