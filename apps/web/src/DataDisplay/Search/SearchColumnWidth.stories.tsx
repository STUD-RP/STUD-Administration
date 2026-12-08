import type { PaginationInformation } from "@repo/models/Entity"
import { noop } from "@repo/utils/function"
import { Package } from "lucide-react"
import { expect } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import type { SearchColumn } from "./Search.ts"
import { SearchProvider } from "./SearchContext.tsx"
import { SearchTable } from "./SearchTable.tsx"
import { useSearchGrouping } from "./useSearchGrouping.ts"
import { useSearchSort } from "./useSearchSort.ts"

interface Room {
  id: string
  name: string
}

const ROOM_NAME_LONG = "Bloc opératoire principal du bâtiment de recherche expérimentale"
const COLUMN_IDS_EMPTY: string[] = []

const nameColumn: SearchColumn<Room> = {
  id: "name",
  accessorKey: "name",
  header: "Nom",
}

const nameIconColumn: SearchColumn<Room> = {
  ...nameColumn,
  cell: (info) => {
    return (
      <span className="inline-flex items-center gap-1">
        <Package size={13} className="shrink-0" />
        <span>{info.row.original.name}</span>
      </span>
    )
  },
}

const getRooms = (lastRoomName: string): Room[] => {
  return Array.from({ length: 10 }, (_, index) => {
    return { id: `room-${index}`, name: index === 9 ? lastRoomName : `Salle ${index}` }
  })
}

interface SearchColumnWidthHarnessProps {
  lastRoomName: string
  hasIcons?: boolean
  enableAutoWidth?: boolean
}
const SearchColumnWidthHarness: React.FC<SearchColumnWidthHarnessProps> = (props) => {
  const { lastRoomName, hasIcons = false, enableAutoWidth = true } = props
  const items = getRooms(lastRoomName)
  const cellColumn = hasIcons ? nameIconColumn : nameColumn
  const columns: Array<SearchColumn<Room>> = [{ ...cellColumn, enableAutoWidth }]

  const paginationInformation: PaginationInformation = {
    page: 1,
    totalItems: items.length,
    itemsPerPage: items.length,
    itemsLength: items.length,
  }

  const sort = useSearchSort({
    sortableColumnIds: COLUMN_IDS_EMPTY,
    sortBy: "name",
    sortDirection: "asc",
    onSortChange: noop,
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: COLUMN_IDS_EMPTY,
    groupBy: null,
    onGroupByChange: noop,
  })

  return (
    <SearchProvider
      preferencesKey="search.columnWidth.stories.preferences"
      columns={columns}
      sort={sort}
      grouping={grouping}
      paginationInformation={paginationInformation}
      isLoading={false}
      isError={false}
    >
      <div className="flex w-40">
        <SearchTable items={items} columns={columns} />
      </div>
    </SearchProvider>
  )
}

const getIsTextCut = (tableCell: HTMLElement): boolean => {
  const textRange = document.createRange()
  textRange.selectNodeContents(tableCell)
  return textRange.getBoundingClientRect().width > tableCell.getBoundingClientRect().width
}

const meta = preview.meta({
  title: "Data Display/SearchColumnWidth",
  component: SearchColumnWidthHarness,
})
export default meta

export const SingleLongCell = meta.story({
  args: { lastRoomName: ROOM_NAME_LONG },
})

SingleLongCell.test(
  "should cut the single long cell of a column instead of widening the column for it",
  async ({ canvas }) => {
    // Arrange - Given
    const longCell = await canvas.findByRole("cell", { name: ROOM_NAME_LONG })

    // Act - When
    const output = getIsTextCut(longCell)

    // Assert - Then
    const expected = true
    await expect(output).toStrictEqual(expected)
  },
)

export const SingleLongCellWithoutAutoWidth = meta.story({
  args: { lastRoomName: ROOM_NAME_LONG, enableAutoWidth: false },
})

SingleLongCellWithoutAutoWidth.test(
  "should show the single long cell whole when its column keeps its natural width",
  async ({ canvas }) => {
    // Arrange - Given
    const longCell = await canvas.findByRole("cell", { name: ROOM_NAME_LONG })

    // Act - When
    const output = getIsTextCut(longCell)

    // Assert - Then
    const expected = false
    await expect(output).toStrictEqual(expected)
  },
)

export const SimilarCells = meta.story({
  args: { lastRoomName: "Salle 10" },
})

SimilarCells.test(
  "should show every cell whole when the cells of a column have similar lengths",
  async ({ canvas }) => {
    // Arrange - Given
    const lastCell = await canvas.findByRole("cell", { name: "Salle 10" })

    // Act - When
    const output = getIsTextCut(lastCell)

    // Assert - Then
    const expected = false
    await expect(output).toStrictEqual(expected)
  },
)

export const SingleLongCellWithIcon = meta.story({
  args: { lastRoomName: ROOM_NAME_LONG, hasIcons: true },
})

SingleLongCellWithIcon.test(
  "should keep the icon and the label of a cell on one line in a column cut to fit most cells",
  async ({ canvas }) => {
    // Arrange - Given
    const label = await canvas.findByText("Salle 1")
    const icon = label.previousElementSibling
    if (icon == null) {
      throw new Error("The cell has no icon.")
    }

    // Act - When
    const output = icon.getBoundingClientRect().right <= label.getBoundingClientRect().left

    // Assert - Then
    const expected = true
    await expect(output).toStrictEqual(expected)
  },
)
