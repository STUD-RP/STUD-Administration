import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import { SORT_DIRECTION_DEFAULT } from "@repo/models/Entity"
import { useState } from "react"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { Button } from "../../Design/Button/Button.tsx"
import { clickDropdownMenuSubItem } from "../../Design/DropdownMenu/clickDropdownMenuSubItem.ts"
import { writeLocalStorageItem } from "../../Hook/localStorage.ts"
import type { SearchColumn } from "./Search.ts"
import {
  getSearchColumnIds,
  SEARCH_CELL_OVERFLOW_DEFAULT,
  SEARCH_COLUMN_RESIZE_KEYBOARD_STEP_PIXELS,
} from "./Search.ts"
import type { SearchPreferences } from "./SearchContext.tsx"
import { SearchProvider } from "./SearchContext.tsx"
import { SearchTable } from "./SearchTable.tsx"
import { useSearchGrouping } from "./useSearchGrouping.ts"
import { useSearchSort } from "./useSearchSort.ts"

interface Member {
  id: string
  lastName: string
  role: string
  city: string
}

const MEMBERS: Member[] = [
  { id: "member-1", lastName: "Bernard", role: "Membre", city: "Strasbourg" },
  { id: "member-2", lastName: "Durand", role: "Membre", city: "Colmar" },
  { id: "member-3", lastName: "Martin", role: "Membre", city: "Strasbourg" },
  { id: "member-4", lastName: "Petit", role: "Président", city: "Mulhouse" },
  { id: "member-5", lastName: "Robert", role: "Trésorier", city: "Strasbourg" },
]

const PREFERENCES_KEY = "search.table.stories.preferences"
const ITEMS_PER_PAGE = 5

const SORTABLE_COLUMN_IDS = ["lastName", "role"] as const
type SortableColumnId = (typeof SORTABLE_COLUMN_IDS)[number]

const GROUPABLE_COLUMN_IDS = ["role", "city"] as const
type GroupableColumnId = (typeof GROUPABLE_COLUMN_IDS)[number]

interface MemberSort {
  sortBy: SortableColumnId
  sortDirection: SortDirection
}

const columns: Array<SearchColumn<Member>> = [
  { id: "lastName", accessorKey: "lastName", header: "Nom" },
  { id: "role", accessorKey: "role", header: "Rôle" },
  { id: "city", accessorKey: "city", header: "Ville" },
]

const COLUMNS_LABEL = "Colonnes"
const COLUMN_HIDE_LABEL = "Masquer la colonne"
const COLUMN_REORDER_LABEL = "Déplacer la colonne"
const COLUMN_GROUP_BY_LABEL = "Grouper par cette colonne"
const GROUP_BY_NONE_LABEL = "Sans regroupement"
const GROUP_BY_REMOVE_LABEL = "Supprimer le regroupement"
const SORT_ASCENDING_LABEL = "Trier par ordre croissant"
const SORT_DESCENDING_LABEL = "Trier par ordre décroissant"
const COLUMN_MOVE_LEFT_LABEL = "Déplacer à gauche"
const COLUMN_MOVE_RIGHT_LABEL = "Déplacer à droite"
const VISIBLE_COLUMNS_LABEL = "Colonnes affichées"
const GROUP_COLLAPSE_LABEL = "Replier le groupe"
const GROUP_EXPAND_LABEL = "Déplier le groupe"
const GROUPS_COLLAPSE_LABEL = "Replier tous les groupes"
const GROUPS_EXPAND_LABEL = "Déplier tous les groupes"
const TABLE_REMOUNT_LABEL = "Recharger le tableau"

interface SearchTableHarnessProps {
  items: Member[]
  initialGroupBy?: GroupableColumnId | null
  isLoading?: boolean
  isError?: boolean
  onSortChange: (sort: MemberSort) => void
  onGroupByChange: (groupBy: GroupableColumnId | null) => void
}
const SearchTableHarness: React.FC<SearchTableHarnessProps> = (props) => {
  const {
    items,
    initialGroupBy = null,
    isLoading = false,
    isError = false,
    onSortChange,
    onGroupByChange,
  } = props
  const [memberSort, setMemberSort] = useState<MemberSort>({
    sortBy: "lastName",
    sortDirection: SORT_DIRECTION_DEFAULT,
  })
  const [groupBy, setGroupBy] = useState(initialGroupBy)
  const [mountCount, setMountCount] = useState(0)

  const paginationInformation: PaginationInformation = {
    page: 1,
    totalItems: items.length,
    itemsPerPage: ITEMS_PER_PAGE,
    itemsLength: items.length,
  }

  const sort = useSearchSort({
    sortableColumnIds: SORTABLE_COLUMN_IDS,
    sortBy: memberSort.sortBy,
    sortDirection: memberSort.sortDirection,
    onSortChange: (nextMemberSort) => {
      setMemberSort(nextMemberSort)
      onSortChange(nextMemberSort)
    },
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: GROUPABLE_COLUMN_IDS,
    groupBy,
    onGroupByChange: (nextGroupBy) => {
      setGroupBy(nextGroupBy)
      onGroupByChange(nextGroupBy)
    },
  })

  return (
    <div className="flex h-96 flex-col gap-3">
      <Button
        variant="subtle"
        className="self-start"
        onClick={() => {
          setMountCount((previousMountCount) => {
            return previousMountCount + 1
          })
        }}
      >
        {TABLE_REMOUNT_LABEL}
      </Button>

      <SearchProvider
        key={mountCount}
        preferencesKey={PREFERENCES_KEY}
        columns={columns}
        sort={sort}
        grouping={grouping}
        paginationInformation={paginationInformation}
        isLoading={isLoading}
        isError={isError}
      >
        <SearchTable items={items} columns={columns} />
      </SearchProvider>
    </div>
  )
}

const openColumnsPopover = async (input: {
  canvasElement: HTMLElement
  userEvent: { click: (element: Element) => Promise<void> }
}): Promise<HTMLElement> => {
  const { canvasElement, userEvent } = input
  await userEvent.click(await within(canvasElement).findByRole("button", { name: COLUMNS_LABEL }))
  const body = within(canvasElement.ownerDocument.body)
  return await body.findByRole("dialog", { name: COLUMNS_LABEL })
}

const openColumnMenu = async (input: {
  canvasElement: HTMLElement
  userEvent: { click: (element: Element) => Promise<void> }
  columnLabel: string
}): Promise<HTMLElement> => {
  const { canvasElement, userEvent, columnLabel } = input
  await userEvent.click(await within(canvasElement).findByRole("button", { name: columnLabel }))
  const body = within(canvasElement.ownerDocument.body)
  return await body.findByRole("menu", { name: columnLabel })
}

const findColumnItem = async (popover: HTMLElement, columnLabel: string): Promise<HTMLElement> => {
  const columnItems = await within(popover).findAllByRole("listitem")
  const columnItem = columnItems.find((item) => {
    return within(item).queryByText(columnLabel) != null
  })
  if (columnItem == null) {
    throw new Error(`The column "${columnLabel}" is not listed.`)
  }
  return columnItem
}

const getColumnWidth = (resizeHandle: HTMLElement): number => {
  return Number(resizeHandle.getAttribute("aria-valuenow"))
}

const getColumnHeaderLabels = (canvasElement: HTMLElement): string[] => {
  return within(canvasElement)
    .getAllByRole("columnheader")
    .flatMap((columnHeader) => {
      const label = columnHeader.textContent
      return label === COLUMNS_LABEL ? [] : [label]
    })
}

const meta = preview.meta({
  title: "Data Display/SearchTable",
  component: SearchTableHarness,
  args: {
    items: MEMBERS,
    onSortChange: fn(),
    onGroupByChange: fn(),
  },
  beforeEach: () => {
    window.localStorage.removeItem(PREFERENCES_KEY)
    return () => {
      window.localStorage.removeItem(PREFERENCES_KEY)
    }
  },
})
export default meta

export const Default = meta.story({})

Default.test("should number the rows of the page", async ({ canvas }) => {
  // Arrange - Given
  const memberCell = await canvas.findByRole("cell", { name: "Durand" })

  // Act - When
  const output = memberCell.closest("tr")

  // Assert - Then
  const expected = "2DurandMembreColmar"
  await expect(output).toHaveTextContent(expected)
})

Default.test("should mark the sorted column with its direction", async ({ canvas }) => {
  // Arrange - Given
  const name = "Nom"

  // Act - When
  const output = await canvas.findByRole("columnheader", { name })

  // Assert - Then
  const expected = "ascending"
  await expect(output).toHaveAttribute("aria-sort", expected)
  await expect(await canvas.findByRole("columnheader", { name: "Rôle" })).not.toHaveAttribute(
    "aria-sort",
  )
})

Default.test(
  "should sort by another column from its menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const columnMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Rôle" })

    // Act - When
    await userEvent.click(
      await within(columnMenu).findByRole("menuitemradio", { name: SORT_ASCENDING_LABEL }),
    )

    // Assert - Then
    const expected: MemberSort = { sortBy: "role", sortDirection: "asc" }
    await expect(args.onSortChange).toHaveBeenCalledWith(expected)
    await expect(await canvas.findByRole("columnheader", { name: "Rôle" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    )
    await expect(await canvas.findByRole("columnheader", { name: "Nom" })).not.toHaveAttribute(
      "aria-sort",
    )
  },
)

Default.test(
  "should reverse the direction of the sorted column from its menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const columnMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Nom" })

    // Act - When
    await userEvent.click(
      await within(columnMenu).findByRole("menuitemradio", { name: SORT_DESCENDING_LABEL }),
    )

    // Assert - Then
    const expected: MemberSort = { sortBy: "lastName", sortDirection: "desc" }
    await expect(args.onSortChange).toHaveBeenCalledWith(expected)
    await expect(await canvas.findByRole("columnheader", { name: "Nom" })).toHaveAttribute(
      "aria-sort",
      "descending",
    )
  },
)

Default.test(
  "should offer no sort on a column that cannot be sorted",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const columnMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Ville" })

    // Act - When
    const output = within(columnMenu).queryByRole("menuitemradio")

    // Assert - Then
    const expected = null
    await expect(output).toBe(expected)
  },
)

Default.test(
  "should open the menu of a column on a right click on its header",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const columnHeader = await canvas.findByRole("columnheader", { name: "Rôle" })

    // Act - When
    await userEvent.pointer({ keys: "[MouseRight]", target: columnHeader })

    // Assert - Then
    const body = within(canvasElement.ownerDocument.body)
    await expect(await body.findByRole("menu", { name: "Rôle" })).toBeVisible()
  },
)

Default.test(
  "should close the menu of a column, its sort unchanged, on a second click on its name",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const columnMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Rôle" })

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: "Rôle" }))

    // Assert - Then
    await waitFor(async () => {
      await expect(columnMenu).not.toBeInTheDocument()
    })
    await expect(args.onSortChange).not.toHaveBeenCalled()
  },
)

Default.test(
  "should group by a column from its menu, then stop grouping from the menu of another one",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const roleMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Rôle" })
    await userEvent.click(
      await within(roleMenu).findByRole("menuitem", { name: COLUMN_GROUP_BY_LABEL }),
    )
    await expect(await canvas.findByRole("row", { name: /Président/u })).toBeVisible()
    const cityMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Ville" })

    // Act - When
    await userEvent.click(
      await within(cityMenu).findByRole("menuitem", { name: GROUP_BY_REMOVE_LABEL }),
    )

    // Assert - Then
    const expected: Array<GroupableColumnId | null> = ["role", null]
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(["Nom", "Rôle", "Ville"])
    })
    for (const [index, groupBy] of expected.entries()) {
      await expect(args.onGroupByChange).toHaveBeenNthCalledWith(index + 1, groupBy)
    }
  },
)

Default.test(
  "should hide a column from its menu, then show it again from the menu of another one",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const cityMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Ville" })
    await userEvent.click(
      await within(cityMenu).findByRole("menuitem", { name: COLUMN_HIDE_LABEL }),
    )
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(["Nom", "Rôle"])
    })
    const lastNameMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Nom" })
    await userEvent.click(
      await within(lastNameMenu).findByRole("menuitem", { name: VISIBLE_COLUMNS_LABEL }),
    )

    // Act - When
    await clickDropdownMenuSubItem({
      userEvent,
      item: await body.findByRole("menuitemcheckbox", { name: "Ville", checked: false }),
    })

    // Assert - Then
    const expected = ["Nom", "Rôle", "Ville"]
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(expected)
    })
  },
)

Default.test(
  "should keep the menu of a column open to move it several slots in a row",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const columnMenu = await openColumnMenu({ canvasElement, userEvent, columnLabel: "Nom" })
    const moveLeftItem = await within(columnMenu).findByRole("menuitem", {
      name: COLUMN_MOVE_LEFT_LABEL,
    })
    const moveRightItem = await within(columnMenu).findByRole("menuitem", {
      name: COLUMN_MOVE_RIGHT_LABEL,
    })
    await expect(moveLeftItem).toHaveAttribute("aria-disabled", "true")

    // Act - When
    await userEvent.click(moveRightItem)
    await userEvent.click(moveRightItem)

    // Assert - Then
    const expected = ["Rôle", "Ville", "Nom"]
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(expected)
    })
    await expect(await canvas.findByRole("row", { name: /Bernard/u })).toHaveTextContent(
      "1MembreStrasbourgBernard",
    )
    await expect(moveRightItem).toHaveAttribute("aria-disabled", "true")
    await expect(moveLeftItem).not.toHaveAttribute("aria-disabled")
  },
)

Default.test(
  "should move a column, its menu closed, by dragging its name onto another header",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const lastNameButton = await canvas.findByRole("button", { name: "Nom" })
    const cityHeader = await canvas.findByRole("columnheader", { name: "Ville" })
    const lastNameRectangle = lastNameButton.getBoundingClientRect()
    const cityRectangle = cityHeader.getBoundingClientRect()
    const clientX = lastNameRectangle.left + 5
    const clientY = lastNameRectangle.top + lastNameRectangle.height / 2

    // Act - When
    await userEvent.pointer([
      { keys: "[MouseLeft>]", target: lastNameButton, coords: { clientX, clientY } },
      { coords: { clientX: clientX + 20, clientY } },
      { coords: { clientX: cityRectangle.left + cityRectangle.width / 2, clientY } },
      { coords: { clientX: cityRectangle.right - 5, clientY } },
      { keys: "[/MouseLeft]" },
    ])

    // Assert - Then
    const expected = ["Rôle", "Ville", "Nom"]
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(expected)
    })
    await expect(within(canvasElement.ownerDocument.body).queryByRole("menu")).toBeNull()
  },
)

Default.test(
  "should keep a column hidden from the columns popover hidden after the table is loaded again",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const popover = await openColumnsPopover({ canvasElement, userEvent })
    const cityItem = await findColumnItem(popover, "Ville")
    await userEvent.click(await within(cityItem).findByRole("button", { name: COLUMN_HIDE_LABEL }))
    await waitFor(async () => {
      await expect(canvas.queryByRole("columnheader", { name: "Ville" })).toBeNull()
    })

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: TABLE_REMOUNT_LABEL }))

    // Assert - Then
    const expected = ["Nom", "Rôle"]
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(expected)
    })
    await expect(canvas.queryByRole("cell", { name: "Colmar" })).toBeNull()
  },
)

Default.test(
  "should show every column again when the columns are reset",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const popover = await openColumnsPopover({ canvasElement, userEvent })
    const cityItem = await findColumnItem(popover, "Ville")
    await userEvent.click(await within(cityItem).findByRole("button", { name: COLUMN_HIDE_LABEL }))
    await waitFor(async () => {
      await expect(canvas.queryByRole("columnheader", { name: "Ville" })).toBeNull()
    })

    // Act - When
    await userEvent.click(await within(popover).findByRole("button", { name: "Réinitialiser" }))

    // Assert - Then
    const expected = ["Nom", "Rôle", "Ville"]
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(expected)
    })
  },
)

Default.test(
  "should move a column with the keyboard from the columns popover",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const popover = await openColumnsPopover({ canvasElement, userEvent })
    const lastNameItem = await findColumnItem(popover, "Nom")
    const reorderButton = await within(lastNameItem).findByRole("button", {
      name: COLUMN_REORDER_LABEL,
    })
    reorderButton.focus()

    // Act - When
    await userEvent.keyboard(" ")
    await waitFor(async () => {
      await expect(reorderButton).toHaveAttribute("aria-pressed", "true")
    })
    await userEvent.keyboard("{ArrowDown}")
    await userEvent.keyboard(" ")

    // Assert - Then
    const expected = ["Rôle", "Nom", "Ville"]
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(expected)
    })
  },
)

Default.test(
  "should group by a column chosen in the columns popover",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const popover = await openColumnsPopover({ canvasElement, userEvent })
    const roleItem = await findColumnItem(popover, "Rôle")
    await expect(
      await within(popover).findByRole("radio", { name: GROUP_BY_NONE_LABEL }),
    ).toBeChecked()

    // Act - When
    await userEvent.click(
      await within(roleItem).findByRole("radio", { name: COLUMN_GROUP_BY_LABEL }),
    )

    // Assert - Then
    const expected: GroupableColumnId = "role"
    await expect(args.onGroupByChange).toHaveBeenCalledWith(expected)
    await expect(await canvas.findByRole("row", { name: /Président/u })).toBeVisible()
  },
)

Default.test(
  "should offer no grouping on a column that cannot be grouped",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const popover = await openColumnsPopover({ canvasElement, userEvent })
    const lastNameItem = await findColumnItem(popover, "Nom")

    // Act - When
    const output = within(lastNameItem).queryByRole("radio")

    // Assert - Then
    const expected = null
    await expect(output).toBe(expected)
  },
)

Default.test(
  "should name a column header after the column only, not after its resize handle",
  async ({ canvas }) => {
    // Arrange - Given
    const resizeHandle = await canvas.findByRole("separator", { name: "Redimensionner Ville" })

    // Act - When
    const output = await canvas.findByRole("columnheader", { name: /^Ville$/u })

    // Assert - Then
    await expect(output).toContainElement(resizeHandle)
  },
)

Default.test(
  "should widen and shrink a column by the keyboard resize step",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const resizeHandle = await canvas.findByRole("separator", { name: "Redimensionner Nom" })
    const input = getColumnWidth(resizeHandle)
    resizeHandle.focus()

    // Act - When
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}")

    // Assert - Then
    const expected = String(input + SEARCH_COLUMN_RESIZE_KEYBOARD_STEP_PIXELS)
    await expect(resizeHandle).toHaveAttribute("aria-valuenow", expected)
  },
)

Default.test(
  "should restore the default width of a resized column with the keyboard",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const resizeHandle = await canvas.findByRole("separator", { name: "Redimensionner Nom" })
    const input = getColumnWidth(resizeHandle)
    resizeHandle.focus()
    await userEvent.keyboard("{ArrowRight}{ArrowRight}")

    // Act - When
    await userEvent.keyboard("{Enter}")

    // Assert - Then
    const expected = String(input)
    await expect(resizeHandle).toHaveAttribute("aria-valuenow", expected)
  },
)

export const Grouped = meta.story({
  args: { initialGroupBy: "role" },
})

Grouped.test(
  "should head each group with its value and its count on the page",
  async ({ canvas, canvasElement }) => {
    // Arrange - Given
    const groupNames = [/Membre/u, /Président/u, /Trésorier/u]

    // Act - When
    const output = await Promise.all(
      groupNames.map(async (name) => {
        const groupRow = await canvas.findByRole("row", { name })
        return groupRow.textContent
      }),
    )

    // Assert - Then
    const expected = ["Membre3", "Président1", "Trésorier1"]
    await expect(output).toEqual(expected)
    await expect(getColumnHeaderLabels(canvasElement)).toEqual(["Nom", "Ville"])
  },
)

Grouped.test(
  "should stop grouping when no grouping is chosen in the columns popover",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const popover = await openColumnsPopover({ canvasElement, userEvent })

    // Act - When
    await userEvent.click(await within(popover).findByRole("radio", { name: GROUP_BY_NONE_LABEL }))

    // Assert - Then
    const expected = null
    await expect(args.onGroupByChange).toHaveBeenCalledWith(expected)
    await waitFor(async () => {
      await expect(getColumnHeaderLabels(canvasElement)).toEqual(["Nom", "Rôle", "Ville"])
    })
  },
)

Grouped.test("should collapse a single group", async ({ canvas, userEvent }) => {
  // Arrange - Given
  const groupRow = within(await canvas.findByRole("row", { name: /Membre/u }))

  // Act - When
  await userEvent.click(await groupRow.findByRole("button", { name: GROUP_COLLAPSE_LABEL }))

  // Assert - Then
  await waitFor(async () => {
    await expect(canvas.queryByRole("cell", { name: "Bernard" })).toBeNull()
  })
  await expect(await groupRow.findByRole("button", { name: GROUP_EXPAND_LABEL })).toHaveAttribute(
    "aria-expanded",
    "false",
  )
  await expect(await canvas.findByRole("cell", { name: "Petit" })).toBeVisible()
})

Grouped.test("should collapse and expand every group at once", async ({ canvas, userEvent }) => {
  // Arrange - Given
  const collapseButton = await canvas.findByRole("button", { name: GROUPS_COLLAPSE_LABEL })

  // Act - When
  await userEvent.click(collapseButton)

  // Assert - Then
  await waitFor(async () => {
    await expect(canvas.queryByRole("cell", { name: "Bernard" })).toBeNull()
  })
  await expect(canvas.queryByRole("cell", { name: "Petit" })).toBeNull()
  await userEvent.click(await canvas.findByRole("button", { name: GROUPS_EXPAND_LABEL }))
  await expect(await canvas.findByRole("cell", { name: "Bernard" })).toBeVisible()
  await expect(await canvas.findByRole("cell", { name: "Petit" })).toBeVisible()
})

Grouped.test(
  "should expand every group again when the grouping changes",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: GROUPS_COLLAPSE_LABEL }))
    await waitFor(async () => {
      await expect(canvas.queryByRole("cell", { name: "Bernard" })).toBeNull()
    })

    const popover = await openColumnsPopover({ canvasElement, userEvent })

    // Act - When
    for (const columnLabel of ["Ville", "Rôle"]) {
      const columnItem = await findColumnItem(popover, columnLabel)
      await userEvent.click(
        await within(columnItem).findByRole("radio", { name: COLUMN_GROUP_BY_LABEL }),
      )
    }

    // Assert - Then
    await expect(await canvas.findByRole("cell", { name: "Bernard" })).toBeVisible()
    await expect(canvas.queryByRole("button", { name: GROUP_EXPAND_LABEL })).toBeNull()
  },
)

export const Loading = meta.story({
  args: { items: [], isLoading: true },
})

Loading.test("should show a placeholder row per expected item", async ({ canvas }) => {
  // Arrange - Given
  const headerRowsCount = 1

  // Act - When
  const output = await canvas.findAllByRole("row")

  // Assert - Then
  const expected = headerRowsCount + ITEMS_PER_PAGE
  await expect(output).toHaveLength(expected)
  await expect(canvas.queryByRole("heading")).toBeNull()
})

export const RequestError = meta.story({
  args: { items: [], isError: true },
})

RequestError.test("should tell that the items could not be loaded", async ({ canvas }) => {
  // Arrange - Given
  const name = "Une erreur s'est produite, veuillez réessayer plus tard."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const Empty = meta.story({
  args: { items: [] },
})

Empty.test("should tell that there is no item", async ({ canvas }) => {
  // Arrange - Given
  const name = "Aucune donnée disponible."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const EmptyWideTable = meta.story({
  args: { items: [] },
  beforeEach: () => {
    writeLocalStorageItem<SearchPreferences>({
      key: PREFERENCES_KEY,
      value: {
        columnOrder: getSearchColumnIds(columns),
        columnVisibility: {},
        columnSizing: { lastName: 1_000 },
        cellOverflow: SEARCH_CELL_OVERFLOW_DEFAULT,
      },
    })
  },
  decorators: [
    (Story) => {
      return (
        <div className="w-80">
          <Story />
        </div>
      )
    },
  ],
})

EmptyWideTable.test(
  "should keep the message in view when the table scrolls sideways",
  async ({ canvas }) => {
    // Arrange - Given
    const heading = await canvas.findByRole("heading", { name: "Aucune donnée disponible." })
    const scrollContainer = canvas.getByRole("table").parentElement
    if (scrollContainer == null) {
      throw new Error("The table has no scroll container.")
    }
    const input = heading.getBoundingClientRect().left

    // Act - When
    scrollContainer.scrollLeft = scrollContainer.scrollWidth

    // Assert - Then
    const expected = input
    await expect(scrollContainer.scrollLeft).toBeGreaterThan(0)
    await expect(heading.getBoundingClientRect().left).toBe(expected)
  },
)
