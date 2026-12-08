import { Combobox as ComboboxComponent } from "./Combobox.tsx"
import { preview } from "../../../.storybook/preview.tsx"
import { expect, fn, within } from "storybook/test"

const meta = preview.meta({
  title: "Design/Combobox",
  component: ComboboxComponent,
})
export default meta

const data = [
  { value: "next.js", label: "Next.js" },
  { value: "sveltekit", label: "SvelteKit" },
  { value: "nuxt.js", label: "Nuxt.js" },
  { value: "remix", label: "Remix" },
  { value: "astro", label: "Astro" },
]

export const Combobox = meta.story({
  args: {
    data,
    onSelect: fn(),
  },
})

Combobox.test(
  "should focus the search input when opening",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("combobox")

    // Act - When
    await userEvent.click(trigger)

    // Assert - Then
    const body = within(canvasElement.ownerDocument.body)
    const searchInput = await body.findByPlaceholderText("Rechercher...")
    await expect(searchInput).toHaveFocus()
  },
)

Combobox.test(
  "should point its trigger to the listbox of its options",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("combobox")

    // Act - When
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)
    const listbox = await body.findByRole("listbox")
    const output = trigger.getAttribute("aria-controls")

    // Assert - Then
    const expected = listbox.id
    await expect(output).toBe(expected)
  },
)

const dataLong = Array.from({ length: 40 }, (_, index) => {
  return { value: `value-${index}`, label: `Label ${index}` }
})

export const InScrollablePage = meta.story({
  args: {
    data: dataLong,
    onSelect: fn(),
  },
  render: (args) => {
    return (
      <div className="h-[300vh]">
        <ComboboxComponent {...args} />
      </div>
    )
  },
})

InScrollablePage.test(
  "should move the highlighted option with the arrow keys without scrolling the page",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("combobox")
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)
    await body.findByPlaceholderText("Rechercher...")
    const input = { scrollY: window.scrollY }

    // Act - When
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}")

    // Assert - Then
    const output = {
      highlightedOption: await body.findByRole("option", { selected: true }),
      scrollY: window.scrollY,
    }
    const expected = { highlightedOptionName: "Label 2", scrollY: input.scrollY }
    await expect(output.highlightedOption).toHaveAccessibleName(expected.highlightedOptionName)
    await expect(output.scrollY).toBe(expected.scrollY)
  },
)

export const Multiple = meta.story({
  args: {
    variant: "multiple",
    data,
    selectedValues: ["remix"],
    onSelect: fn(),
  },
})

Multiple.test(
  "should add the picked option to the selected values",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("combobox", { name: "Remix" })
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: "Astro" }))

    // Assert - Then
    const expected = ["remix", "astro"]
    await expect(args.onSelect).toHaveBeenCalledWith(expected)
  },
)

Multiple.test(
  "should remove an already selected option from the selected values",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("combobox", { name: "Remix" })
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: "Remix" }))

    // Assert - Then
    const expected: string[] = []
    await expect(args.onSelect).toHaveBeenCalledWith(expected)
  },
)
