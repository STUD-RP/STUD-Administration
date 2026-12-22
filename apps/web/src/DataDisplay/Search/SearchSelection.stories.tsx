import type { PaginationInformation } from "@repo/models/Entity"
import { noop } from "@repo/utils/function"
import { Trash2 } from "lucide-react"
import { useState } from "react"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { Button } from "../../Design/Button/Button.tsx"
import { useBoolean } from "../../Hook/useBoolean.ts"
import type { SearchColumn, SearchRowId } from "./Search.ts"
import { SearchActionGroup, SearchActionsContainer } from "./SearchActionsContainer.tsx"
import { SearchProvider } from "./SearchContext.tsx"
import { SearchPagination } from "./SearchPagination.tsx"
import {
  SearchSelection,
  SearchSelectionActionItem,
  SearchSelectionContent,
  SearchSelectionTrigger,
} from "./SearchSelectionActions.tsx"
import { SearchTable } from "./SearchTable.tsx"
import { useSearchGrouping } from "./useSearchGrouping.ts"
import { useSearchSort } from "./useSearchSort.ts"

interface Person {
  id: string
  name: string
}

const PEOPLE_BY_PAGE: Record<number, Person[]> = {
  1: [
    { id: "person-1", name: "Alice" },
    { id: "person-2", name: "Bob" },
  ],
  2: [
    { id: "person-3", name: "Charlie" },
    { id: "person-4", name: "Diana" },
  ],
}

const ITEMS_PER_PAGE = 2
const SORTABLE_COLUMN_IDS = ["name"] as const
const LOCKED_PERSON_IDS_DEFAULT: Array<Person["id"]> = []

const ROW_SELECT_LABEL = "Sélectionner la ligne"
const ROWS_SELECT_ALL_LABEL = "Tout sélectionner"
const SELECTION_CLEAR_LABEL = "Effacer la sélection"
const SELECTION_ACTIONS_LABEL = "Actions"
const DELETE_LABEL = "Supprimer"
const SEARCH_SLOWLY_LABEL = "Lancer une recherche lente"

const columns: Array<SearchColumn<Person>> = [
  {
    id: "name",
    accessorKey: "name",
    header: "Nom",
  },
]

const getPersonRowId = (person: Person): string => {
  return person.id
}

interface SearchSelectionHarnessProps {
  lockedPersonIds?: Array<Person["id"]>
  onDelete: (selectedRowIds: SearchRowId[]) => void
}
const SearchSelectionHarness: React.FC<SearchSelectionHarnessProps> = (props) => {
  const { lockedPersonIds = LOCKED_PERSON_IDS_DEFAULT, onDelete } = props
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState("")
  const { value: isShowingPreviousItems, setTrue: showPreviousItems } = useBoolean()

  const items =
    query === ""
      ? (PEOPLE_BY_PAGE[page] ?? [])
      : Object.values(PEOPLE_BY_PAGE)
          .flat()
          .filter((person) => {
            return person.name.toLowerCase().includes(query.toLowerCase())
          })

  const paginationInformation: PaginationInformation = {
    page,
    totalItems: Object.values(PEOPLE_BY_PAGE).flat().length,
    itemsPerPage: ITEMS_PER_PAGE,
    itemsLength: items.length,
  }

  const sort = useSearchSort({
    sortableColumnIds: SORTABLE_COLUMN_IDS,
    sortBy: "name",
    sortDirection: "asc",
    onSortChange: noop,
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: SORTABLE_COLUMN_IDS,
    groupBy: null,
    onGroupByChange: noop,
  })

  return (
    <SearchProvider
      preferencesKey="search.selection.stories.preferences"
      columns={columns}
      isShowingPreviousItems={isShowingPreviousItems}
      sort={sort}
      grouping={grouping}
      paginationInformation={paginationInformation}
      isLoading={false}
      isError={false}
    >
      {["Alice", "Diana"].map((name) => {
        return (
          <Button
            key={name}
            type="button"
            onClick={() => {
              setQuery(name)
            }}
          >
            {`Rechercher ${name}`}
          </Button>
        )
      })}

      <Button type="button" onClick={showPreviousItems}>
        {SEARCH_SLOWLY_LABEL}
      </Button>

      <SearchTable
        items={items}
        columns={columns}
        getRowId={getPersonRowId}
        getRowCanSelect={(person) => {
          return !lockedPersonIds.includes(person.id)
        }}
        getRowSelectionTooltip={(person) => {
          return lockedPersonIds.includes(person.id) ? "Ce membre est verrouillé." : null
        }}
      />

      <SearchActionsContainer>
        <SearchActionGroup>
          <SearchSelection>
            <SearchSelectionTrigger />
            <SearchSelectionContent>
              <SearchSelectionActionItem
                variant="destructive"
                icon={<Trash2 />}
                onAction={onDelete}
              >
                {DELETE_LABEL}
              </SearchSelectionActionItem>
            </SearchSelectionContent>
          </SearchSelection>
        </SearchActionGroup>

        <SearchPagination
          paginationInformation={paginationInformation}
          goToPage={(nextPage) => {
            setQuery("")
            setPage(nextPage)
          }}
        />

        <SearchActionGroup />
      </SearchActionsContainer>
    </SearchProvider>
  )
}

const meta = preview.meta({
  title: "Data Display/SearchSelection",
  component: SearchSelectionHarness,
  args: { onDelete: fn() },
})
export default meta

export const AcrossPages = meta.story({})

AcrossPages.test(
  "should keep a row selected on a previous page selected",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const clickFirstRowCheckbox = async (): Promise<void> => {
      const [firstRowCheckbox] = await canvas.findAllByRole("checkbox", {
        name: ROW_SELECT_LABEL,
      })
      if (firstRowCheckbox == null) {
        throw new Error("The first row checkbox is missing.")
      }
      await userEvent.click(firstRowCheckbox)
    }
    await clickFirstRowCheckbox()

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: "Page suivante" }))
    await clickFirstRowCheckbox()

    // Assert - Then
    const expected = "2 / 4 résultats"
    await expect(await canvas.findByText(expected)).toBeVisible()
  },
)

export const AcrossQueries = meta.story({})

AcrossQueries.test(
  "should keep the rows selected under earlier queries selected",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const selectOnlyResultOf = async (name: string): Promise<void> => {
      await userEvent.click(await canvas.findByRole("button", { name: `Rechercher ${name}` }))
      await userEvent.click(await canvas.findByRole("checkbox", { name: ROW_SELECT_LABEL }))
    }
    await selectOnlyResultOf("Alice")

    // Act - When
    await selectOnlyResultOf("Diana")

    // Assert - Then
    const expected = "2 / 4 résultats"
    await expect(await canvas.findByText(expected)).toBeVisible()
  },
)

export const BulkActions = meta.story({})

BulkActions.test("should offer no bulk action while no row is selected", async ({ canvas }) => {
  // Arrange - Given
  const name = SELECTION_ACTIONS_LABEL

  // Act - When
  const output = await canvas.findByRole("button", { name })

  // Assert - Then
  await expect(output).toBeDisabled()
})

BulkActions.test(
  "should run a bulk action on the selected rows",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("checkbox", { name: ROWS_SELECT_ALL_LABEL }))
    await userEvent.click(await canvas.findByRole("button", { name: SELECTION_ACTIONS_LABEL }))

    // Act - When
    await userEvent.click(await body.findByRole("menuitem", { name: DELETE_LABEL }))

    // Assert - Then
    const expected = ["person-1", "person-2"]
    await expect(args.onDelete).toHaveBeenCalledWith(expected)
  },
)

BulkActions.test("should clear the selection", async ({ canvas, userEvent }) => {
  // Arrange - Given
  await userEvent.click(await canvas.findByRole("checkbox", { name: ROWS_SELECT_ALL_LABEL }))
  await expect(await canvas.findByText("2 / 4 résultats")).toBeVisible()

  // Act - When
  await userEvent.click(await canvas.findByRole("button", { name: SELECTION_CLEAR_LABEL }))

  // Assert - Then
  const expected = "4 résultats"
  await expect(await canvas.findByText(expected)).toBeVisible()
  await expect(
    await canvas.findByRole("checkbox", { name: ROWS_SELECT_ALL_LABEL }),
  ).not.toBeChecked()
})

export const LockedRow = meta.story({
  args: { lockedPersonIds: ["person-2"] },
})

LockedRow.test(
  "should leave out a row that cannot be selected when selecting every row",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const selectAllCheckbox = await canvas.findByRole("checkbox", { name: ROWS_SELECT_ALL_LABEL })

    // Act - When
    await userEvent.click(selectAllCheckbox)

    // Assert - Then
    const expected = "1 / 4 résultats"
    await expect(await canvas.findByText(expected)).toBeVisible()
    const [, lockedRowCheckbox] = await canvas.findAllByRole("checkbox", { name: ROW_SELECT_LABEL })
    await expect(lockedRowCheckbox).toBeDisabled()
    await expect(lockedRowCheckbox).not.toBeChecked()
  },
)

export const PreviousItems = meta.story({})

PreviousItems.test(
  "should not let more rows be selected while the previous items show, but let the selected ones be cleared",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const [aliceCheckbox, bobCheckbox] = await canvas.findAllByRole("checkbox", {
      name: ROW_SELECT_LABEL,
    })
    if (aliceCheckbox == null) {
      throw new Error("The first row checkbox is missing.")
    }
    await userEvent.click(aliceCheckbox)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SEARCH_SLOWLY_LABEL }))

    // Assert - Then
    await expect(bobCheckbox).toBeDisabled()
    await expect(
      await canvas.findByRole("checkbox", { name: ROWS_SELECT_ALL_LABEL }),
    ).toBeDisabled()
    await userEvent.click(aliceCheckbox)
    await expect(aliceCheckbox).not.toBeChecked()
    await expect(aliceCheckbox).toBeDisabled()
  },
)
