import type { PaginationInformation } from "@repo/models/Entity"
import { noop } from "@repo/utils/function"
import { expect, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import type { SearchColumn } from "./Search.ts"
import { SearchProvider } from "./SearchContext.tsx"
import { SearchTable } from "./SearchTable.tsx"
import { useSearchGrouping } from "./useSearchGrouping.ts"
import { useSearchSort } from "./useSearchSort.ts"

interface Member {
  id: string
  lastName: string
  email: string
  role: string
  city: string
  language: string
}

const MEMBERS: Member[] = [
  {
    id: "member-1",
    lastName: "Bernard",
    email: "bernard@example.com",
    role: "Membre",
    city: "Strasbourg",
    language: "Français",
  },
  {
    id: "member-2",
    lastName: "Durand",
    email: "durand@example.com",
    role: "Président",
    city: "Colmar",
    language: "Allemand",
  },
]

const PREFERENCES_KEY = "search.columnsPopover.stories.preferences"
const COLUMN_IDS_EMPTY: string[] = []

const COLUMNS_LABEL = "Colonnes"
const COLUMN_REORDER_LABEL = "Déplacer la colonne"

const columns: Array<SearchColumn<Member>> = [
  { id: "lastName", accessorKey: "lastName", header: "Nom" },
  { id: "email", accessorKey: "email", header: "E-mail" },
  { id: "role", accessorKey: "role", header: "Rôle" },
  { id: "city", accessorKey: "city", header: "Ville" },
  { id: "language", accessorKey: "language", header: "Langue" },
]

interface SearchColumnsPopoverHarnessProps {}
const SearchColumnsPopoverHarness: React.FC<SearchColumnsPopoverHarnessProps> = () => {
  const paginationInformation: PaginationInformation = {
    page: 1,
    totalItems: MEMBERS.length,
    itemsPerPage: MEMBERS.length,
    itemsLength: MEMBERS.length,
  }

  const sort = useSearchSort({
    sortableColumnIds: COLUMN_IDS_EMPTY,
    sortBy: "lastName",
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
      preferencesKey={PREFERENCES_KEY}
      columns={columns}
      sort={sort}
      grouping={grouping}
      paginationInformation={paginationInformation}
      isLoading={false}
      isError={false}
    >
      <SearchTable items={MEMBERS} columns={columns} />
    </SearchProvider>
  )
}

const meta = preview.meta({
  title: "Data Display/SearchColumnsPopover",
  component: SearchColumnsPopoverHarness,
  beforeEach: () => {
    window.localStorage.removeItem(PREFERENCES_KEY)
    return () => {
      window.localStorage.removeItem(PREFERENCES_KEY)
    }
  },
})
export default meta

export const KeyboardReorder = meta.story({})

KeyboardReorder.test(
  "should move a column one slot per arrow key press with the keyboard only",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: COLUMNS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    const columnsPopover = within(await body.findByRole("dialog", { name: COLUMNS_LABEL }))
    const [firstReorderButton] = await columnsPopover.findAllByRole("button", {
      name: COLUMN_REORDER_LABEL,
    })
    if (firstReorderButton == null) {
      throw new Error("The first column reorder button is missing.")
    }
    firstReorderButton.focus()

    // Act - When
    await userEvent.keyboard(" ")
    await waitFor(async () => {
      await expect(firstReorderButton).toHaveAttribute("aria-pressed", "true")
    })
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}")
    await userEvent.keyboard(" ")

    // Assert - Then
    const expected = ["E-mail", "Rôle", "Ville", "Langue", "Nom"]
    await waitFor(async () => {
      const output = columnsPopover.getAllByRole("listitem").map((columnItem) => {
        return columnItem.textContent
      })
      await expect(output).toEqual(expected)
    })
  },
)
