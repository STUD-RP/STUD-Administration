import type { LogDataSearchFilters } from "@repo/models/LogData"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { LogDataSearchHeader } from "./LogDataSearchHeader.tsx"

const FILTERS_LABEL = "Filtres"
const FILTERS_CLEARED: LogDataSearchFilters = {
  table: null,
  action: null,
  field: null,
  modifiedBy: null,
}

const chooseFilterValue = async (input: {
  canvasElement: HTMLElement
  userEvent: { click: (element: Element) => Promise<void> }
  filterLabel: string
  valueLabel: string
}): Promise<void> => {
  const { canvasElement, userEvent, filterLabel, valueLabel } = input
  const body = within(canvasElement.ownerDocument.body)

  await userEvent.click(await within(canvasElement).findByRole("button", { name: FILTERS_LABEL }))
  const filterSection = await body.findByRole("region", { name: filterLabel })
  await userEvent.click(await within(filterSection).findByRole("combobox"))
  await userEvent.click(await body.findByRole("option", { name: valueLabel }))
}

const meta = preview.meta({
  title: "LogData/LogDataSearchHeader",
  component: LogDataSearchHeader,
  args: {
    entityTable: null,
    query: null,
    onQueryChange: fn(),
    filters: FILTERS_CLEARED,
    onFiltersChange: fn(),
    filterValues: {
      tables: ["Association", "User"],
      fields: [
        { table: "Association", field: "name" },
        { table: "User", field: "displayName" },
      ],
      modifiedBy: [],
    },
    modifiedAtRange: [null, null],
    onModifiedAtRangeChange: fn(),
  },
})
export default meta

export const Global = meta.story({})

Global.test(
  "should filter the global history by a kind of entity",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const valueLabel = "Utilisateur"

    // Act - When
    await chooseFilterValue({ canvasElement, userEvent, filterLabel: "Entité", valueLabel })

    // Assert - Then
    const expected: LogDataSearchFilters = { ...FILTERS_CLEARED, table: ["User"] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

Global.test(
  "should tell apart the fields of two entities that share a label",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const valueLabel = "Utilisateur - Nom"

    // Act - When
    await chooseFilterValue({ canvasElement, userEvent, filterLabel: "Champ", valueLabel })

    // Assert - Then
    const expected: LogDataSearchFilters = { ...FILTERS_CLEARED, field: ["displayName"] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

export const FieldOfTwoEntities = meta.story({
  args: {
    entityTable: null,
    filterValues: {
      tables: ["Association", "Ticket"],
      fields: [
        { table: "Association", field: "status" },
        { table: "Ticket", field: "status" },
      ],
      modifiedBy: [],
    },
  },
})

FieldOfTwoEntities.test(
  "should name both entities of a field they share, as it filters the history of both",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const valueLabel = "Association - Statut, Ticket - Statut"

    // Act - When
    await chooseFilterValue({ canvasElement, userEvent, filterLabel: "Champ", valueLabel })

    // Assert - Then
    const expected: LogDataSearchFilters = { ...FILTERS_CLEARED, field: ["status"] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

export const OneEntity = meta.story({
  args: { entityTable: "Association" },
})

OneEntity.test(
  "should not offer to filter the history of one entity by kind",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    await body.findByRole("region", { name: "Champ" })

    // Assert - Then
    await expect(body.queryByRole("region", { name: "Entité" })).toBeNull()
  },
)
