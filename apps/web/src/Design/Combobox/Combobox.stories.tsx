import { useState } from "react"
import type { ComboboxDataItem, ComboboxMultiProps } from "./Combobox.tsx"
import { Combobox as ComboboxComponent } from "./Combobox.tsx"
import { FormFieldLabel } from "../Form/FormField.tsx"
import { preview } from "../../../.storybook/preview.tsx"
import { expect, fn, waitFor, within } from "storybook/test"

const meta = preview.meta({
  title: "Design/Combobox",
  component: ComboboxComponent,
  args: { "aria-label": "Framework" },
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

const FIELD_ID = "framework"
const FIELD_LABEL = "Framework"

export const Labelled = meta.story({
  args: {
    id: FIELD_ID,
    "aria-label": undefined,
    data,
    selectedValue: "remix",
    onSelect: fn(),
  },
  render: (args) => {
    return (
      <>
        <FormFieldLabel htmlFor={FIELD_ID}>{FIELD_LABEL}</FormFieldLabel>
        <ComboboxComponent {...args} />
      </>
    )
  },
})

Labelled.test(
  "should be named after its label, and show the selected value",
  async ({ canvas }) => {
    // Arrange - Given
    const input = { role: "combobox", name: FIELD_LABEL }

    // Act - When
    const output = await canvas.findByRole(input.role, { name: input.name })

    // Assert - Then
    const expected = "Remix"
    await expect(output).toHaveTextContent(expected)
  },
)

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
    const trigger = await canvas.findByRole("combobox")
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
    const trigger = await canvas.findByRole("combobox")
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: "Remix" }))

    // Assert - Then
    const expected: string[] = []
    await expect(args.onSelect).toHaveBeenCalledWith(expected)
  },
)

const ASYNC_PAGE_SIZE = 10
const ASYNC_DATA: ComboboxDataItem[] = Array.from({ length: 3 * ASYNC_PAGE_SIZE }, (_, index) => {
  const position = index + 1
  return { value: `framework-${position}`, label: `Framework ${position}` }
})

const ComboboxAsyncDataSource: React.FC<ComboboxMultiProps<ComboboxDataItem[]>> = (props) => {
  const { search, selectedValues: initialSelectedValues = [], onSelect, ...rest } = props
  const [searchValue, setSearchValue] = useState("")
  const [loadedPagesCount, setLoadedPagesCount] = useState(1)
  const [selectedValues, setSelectedValues] = useState(initialSelectedValues)

  const matchingItems = ASYNC_DATA.filter((item) => {
    return item.label.toLowerCase().includes(searchValue.toLowerCase())
  })
  const loadedItems = matchingItems.slice(0, loadedPagesCount * ASYNC_PAGE_SIZE)
  const selectedItemsNotLoaded = ASYNC_DATA.filter((item) => {
    return selectedValues.includes(item.value) && !loadedItems.includes(item)
  })

  return (
    <ComboboxComponent
      {...rest}
      variant="multiple"
      data={[...loadedItems, ...selectedItemsNotLoaded]}
      selectedValues={selectedValues}
      onSelect={(values) => {
        onSelect(values)
        setSelectedValues(values)
      }}
      search={{
        value: searchValue,
        onChange: (value) => {
          search?.onChange(value)
          setSearchValue(value)
          setLoadedPagesCount(1)
        },
        isLoading: false,
        isError: false,
        hasMore: loadedItems.length < matchingItems.length,
        isLoadingMore: false,
        onLoadMore: () => {
          search?.onLoadMore()
          setLoadedPagesCount((count) => {
            return count + 1
          })
        },
      }}
    />
  )
}

export const Async = meta.story({
  args: {
    variant: "multiple",
    data: [],
    onSelect: fn(),
    search: {
      value: "",
      onChange: fn(),
      isLoading: false,
      isError: false,
      hasMore: true,
      isLoadingMore: false,
      onLoadMore: fn(),
    },
  },
  render: (args) => {
    return <ComboboxAsyncDataSource {...(args as ComboboxMultiProps<ComboboxDataItem[]>)} />
  },
})

Async.test(
  "should hand the typed search to the parent",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("combobox"))
    const body = within(canvasElement.ownerDocument.body)
    const searchInput = await body.findByPlaceholderText("Rechercher...")

    // Act - When
    await userEvent.type(searchInput, "Framework 2")

    // Assert - Then
    const expected = "Framework 2"
    await expect(args.search?.onChange).toHaveBeenLastCalledWith(expected)
    await expect(await body.findByRole("option", { name: "Framework 20" })).toBeVisible()
  },
)

Async.test(
  "should load the next page once scrolled to the end of the list",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("combobox"))
    const body = within(canvasElement.ownerDocument.body)
    const list = await body.findByRole("listbox")

    // Act - When
    list.scrollTop = list.scrollHeight

    // Assert - Then
    await waitFor(async () => {
      await expect(args.search?.onLoadMore).toHaveBeenCalled()
    })
    await expect(await body.findByRole("option", { name: "Framework 11" })).toBeInTheDocument()
  },
)

Async.test(
  "should clear the search once closed",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("combobox"))
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.type(await body.findByPlaceholderText("Rechercher..."), "Framework 2")

    // Act - When
    await userEvent.keyboard("{Escape}")

    // Assert - Then
    const expected = ""
    await expect(args.search?.onChange).toHaveBeenLastCalledWith(expected)
  },
)

export const AsyncWithSelectedValue = meta.story({
  ...Async.input,
  args: { ...Async.input.args, selectedValues: ["framework-30"] },
})

AsyncWithSelectedValue.test(
  "should keep the label of a selected item outside the loaded page",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("combobox")
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(trigger)

    // Assert - Then
    const expected = "Framework 30"
    await expect(trigger).toHaveTextContent(expected)
    await expect(await body.findByRole("option", { name: expected })).toBeVisible()
  },
)

export const AsyncError = meta.story({
  args: {
    variant: "multiple",
    data: [],
    onSelect: fn(),
    search: { ...Async.input.args.search, hasMore: false, isError: true },
  },
})

AsyncError.test(
  "should show an error instead of an empty list when the search fails",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("combobox")
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(trigger)

    // Assert - Then
    const expected = "Une erreur s'est produite, veuillez réessayer plus tard."
    await expect(await body.findByRole("heading", { name: expected })).toBeVisible()
  },
)
