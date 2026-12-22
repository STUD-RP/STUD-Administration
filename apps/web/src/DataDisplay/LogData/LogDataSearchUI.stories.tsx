import { maskIBAN } from "@repo/models/Association"
import type { CalendarDayRange, PaginationInformation } from "@repo/models/Entity"
import { CalendarDayZod, PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import type { LogData, LogDataSearchFilters } from "@repo/models/LogData"
import {
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
} from "@repo/models/mock/Association"
import { USER_AUDE_MOCK, USER_MINA_MOCK, USER_THEO_MOCK } from "@repo/models/mock/AuthUser"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import type { LogDataSearchUIProps } from "./LogDataSearchUI.tsx"
import { LogDataSearchUI } from "./LogDataSearchUI.tsx"

const PREFERENCES_KEYS = ["logData.search.preferences", "logData.searchGlobal.preferences"]

const FILTERS_LABEL = "Filtres"
const FILTERS_CLEARED: LogDataSearchFilters = {
  table: null,
  action: null,
  field: null,
  modifiedBy: null,
}

const ASSOCIATION_ENTITY = {
  table: "Association",
  entityId: ASSOCIATION_CNAMUS_MOCK.id,
  entityName: ASSOCIATION_CNAMUS_MOCK.name,
} as const
const USER_ENTITY = {
  table: "User",
  entityId: USER_AUDE_MOCK.id,
  entityName: USER_AUDE_MOCK.displayName,
} as const
const MODIFIED_AT_RANGE_CLEARED: CalendarDayRange = [null, null]

type EntityMock = typeof ASSOCIATION_ENTITY | typeof USER_ENTITY

const getCreation = (entity: EntityMock): LogData => {
  return {
    ...entity,
    id: `creation-${entity.entityId}`,
    action: "create",
    field: null,
    oldValue: null,
    newValue: null,
    modifiedAt: new Date("2026-11-02T09:15:00.000Z"),
    modifiedBy: { id: USER_THEO_MOCK.id, displayName: USER_THEO_MOCK.displayName },
  }
}

const getChange = (
  entity: EntityMock,
  change: Pick<LogData, "field" | "oldValue" | "newValue">,
): LogData => {
  return {
    ...entity,
    ...change,
    id: `${change.field}-${entity.entityId}`,
    action: "update",
    modifiedAt: new Date("2026-12-08T13:40:00.000Z"),
    modifiedBy: { id: USER_MINA_MOCK.id, displayName: USER_MINA_MOCK.displayName },
  }
}

const ASSOCIATION_HISTORY: LogData[] = [
  getChange(ASSOCIATION_ENTITY, {
    field: "bankAccountIBAN",
    oldValue: null,
    newValue: maskIBAN(ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK.bankAccount.iban),
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "sumupAccountApiKey",
    oldValue: null,
    newValue: "********",
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "status",
    oldValue: "active",
    newValue: "suspended",
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "commissionRate",
    oldValue: 0.045,
    newValue: 0.03,
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "membershipFee",
    oldValue: { cents: 0, currency: "EUR" },
    newValue: { cents: 11_00, currency: "EUR" },
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "primaryColor",
    oldValue: null,
    newValue: "#0B5FFF",
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "addressCountryISO",
    oldValue: "BE",
    newValue: "FR",
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "siret",
    oldValue: null,
    newValue: ASSOCIATION_CNAMUS_MOCK.siret,
  }),
  getChange(ASSOCIATION_ENTITY, {
    field: "name",
    oldValue: "CNAM US",
    newValue: "CNAMUS",
  }),
  getCreation(ASSOCIATION_ENTITY),
]

const USER_HISTORY: LogData[] = [
  getChange(USER_ENTITY, {
    field: "associations",
    oldValue: ["CNAMUS"],
    newValue: ["ADECAWEB", "CNAMUS"],
  }),
  getChange(USER_ENTITY, {
    field: "role",
    oldValue: "superAdministrator",
    newValue: "associationAdministrator",
  }),
  getChange(USER_ENTITY, {
    field: "timezoneAutoDetected",
    oldValue: true,
    newValue: false,
  }),
  getChange(USER_ENTITY, {
    field: "theme",
    oldValue: "system",
    newValue: "dark",
  }),
  getChange(USER_ENTITY, {
    field: "i18nLocale",
    oldValue: "fr-FR",
    newValue: "en-GB",
  }),
  getCreation(USER_ENTITY),
]

const getPaginationInformation = (items: LogData[]): PaginationInformation => {
  return {
    page: 1,
    totalItems: items.length,
    itemsPerPage: PAGINATION_PER_PAGE_DEFAULT,
    itemsLength: items.length,
  }
}

const defaultProps: LogDataSearchUIProps = {
  entityTable: "Association",
  items: ASSOCIATION_HISTORY,
  paginationInformation: getPaginationInformation(ASSOCIATION_HISTORY),
  isLoading: false,
  isError: false,
  query: null,
  onQueryChange: fn(),
  filters: FILTERS_CLEARED,
  onFiltersChange: fn(),
  filterValues: {
    tables: ["Association"],
    fields: ["addressCountryISO", "bankAccountIBAN", "name", "siret"].map((field) => {
      return { table: "Association", field }
    }),
    modifiedBy: [
      { id: USER_MINA_MOCK.id, displayName: USER_MINA_MOCK.displayName },
      { id: USER_THEO_MOCK.id, displayName: USER_THEO_MOCK.displayName },
    ],
  },
  modifiedAtRange: MODIFIED_AT_RANGE_CLEARED,
  onModifiedAtRangeChange: fn(),
  hasActiveFilters: false,
  onFiltersReset: fn(),
  sortBy: "modifiedAt",
  sortDirection: "desc",
  onSortChange: fn(),
  groupBy: null,
  onGroupByChange: fn(),
  goToPage: fn(),
}

const HEADER_ROWS_COUNT = 1

const getHistoryRowTexts = async (canvasElement: HTMLElement): Promise<string[][]> => {
  const rows = await within(canvasElement).findAllByRole("row")
  return rows.slice(HEADER_ROWS_COUNT).map((row) => {
    const [, ...cells] = within(row).getAllByRole("cell")
    return cells.map((cell) => {
      return cell.textContent.replaceAll(/\s/gu, " ")
    })
  })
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

const clearPreferences = (): void => {
  for (const preferencesKey of PREFERENCES_KEYS) {
    window.localStorage.removeItem(preferencesKey)
  }
}

const meta = preview.meta({
  title: "LogData/LogDataSearchUI",
  component: LogDataSearchUI,
  args: {
    ...defaultProps,
  },
  decorators: [
    (Story) => {
      return (
        <div className="flex h-144 flex-col">
          <Story />
        </div>
      )
    },
  ],
  beforeEach: () => {
    clearPreferences()
    return clearPreferences
  },
})
export default meta

export const Association = meta.story({})

Association.test(
  "should tell who changed which field of the association, when, and from what to what",
  async ({ canvasElement }) => {
    // Arrange - Given
    const changedAt = "08 déc. 2026, 14:40"
    const change = [changedAt, USER_MINA_MOCK.displayName, "Modification"]

    // Act - When
    const output = await getHistoryRowTexts(canvasElement)

    // Assert - Then
    const expected = [
      [...change, "IBAN", "", "FR04 **** **** **** **** **** 117"],
      [...change, "Clé API SumUp", "", "********"],
      [...change, "Statut", "Active", "Suspendue"],
      [...change, "Commission", "4,5 %", "3 %"],
      [...change, "Cotisation annuelle", "0,00 €", "11,00 €"],
      [...change, "Couleur principale", "", "#0B5FFF"],
      [...change, "Pays", "Belgique", "France"],
      [...change, "SIRET", "", "775 672 271 00001"],
      [...change, "Nom", "CNAM US", "CNAMUS"],
      ["02 nov. 2026, 10:15", USER_THEO_MOCK.displayName, "Création", "", "", ""],
    ]
    await expect(output).toEqual(expected)
  },
)

Association.test("should search the history once the typing pauses", async (context) => {
  // Arrange - Given
  const { canvas, userEvent, args } = context
  const searchBox = await canvas.findByRole("searchbox", { name: "Rechercher..." })

  // Act - When
  await userEvent.type(searchBox, "cnam")

  // Assert - Then
  const expected = "cnam"
  await waitFor(async () => {
    await expect(args.onQueryChange).toHaveBeenCalledWith(expected)
  })
})

Association.test(
  "should filter the history by a field, named the way the form names it",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const valueLabel = "IBAN"

    // Act - When
    await chooseFilterValue({ canvasElement, userEvent, filterLabel: "Champ", valueLabel })

    // Assert - Then
    const expected: LogDataSearchFilters = { ...FILTERS_CLEARED, field: ["bankAccountIBAN"] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

Association.test(
  "should filter the history by the user behind the changes",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const valueLabel = USER_MINA_MOCK.displayName

    // Act - When
    await chooseFilterValue({ canvasElement, userEvent, filterLabel: "Modifié par", valueLabel })

    // Assert - Then
    const expected: LogDataSearchFilters = { ...FILTERS_CLEARED, modifiedBy: [USER_MINA_MOCK.id] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

export const User = meta.story({
  args: {
    entityTable: "User",
    items: USER_HISTORY,
    paginationInformation: getPaginationInformation(USER_HISTORY),
    filterValues: {
      ...defaultProps.filterValues,
      tables: ["User"],
      fields: ["associations", "i18nLocale", "role", "theme", "timezoneAutoDetected"].map(
        (field) => {
          return { table: "User", field }
        },
      ),
    },
  },
})

User.test("should show the values the way the rest of the app does", async ({ canvasElement }) => {
  // Arrange - Given
  const fieldColumnIndex = 3

  // Act - When
  const rows = await getHistoryRowTexts(canvasElement)
  const output = rows.map((row) => {
    return row.slice(fieldColumnIndex)
  })

  // Assert - Then
  const expected = [
    ["Associations", "CNAMUS", "ADECAWEBCNAMUS"],
    ["Rôle", "Super administrateur", "Administrateur d'association"],
    ["Fuseau horaire automatique", "Oui", "Non"],
    ["Thème", "Système", "Sombre"],
    ["Langue", "Français", "English"],
    ["", "", ""],
  ]
  await expect(output).toEqual(expected)
})

const GLOBAL_HISTORY = [...USER_HISTORY, ...ASSOCIATION_HISTORY]

export const Global = meta.story({
  args: {
    entityTable: null,
    items: GLOBAL_HISTORY,
    paginationInformation: getPaginationInformation(GLOBAL_HISTORY),
  },
})

Global.test("should name and link the entity of each change", async ({ canvas }) => {
  // Arrange - Given
  const associationLinks = await canvas.findAllByRole("link", {
    name: ASSOCIATION_CNAMUS_MOCK.name,
  })
  const userLinks = await canvas.findAllByRole("link", { name: USER_AUDE_MOCK.displayName })

  // Act - When
  const output = new Set(
    [...associationLinks, ...userLinks].map((link) => {
      return link.getAttribute("href")
    }),
  )

  // Assert - Then
  const expected = new Set([
    `/user/associations/${ASSOCIATION_CNAMUS_MOCK.id}`,
    `/user/users/${USER_AUDE_MOCK.id}`,
  ])
  await expect(output).toEqual(expected)
})

export const GlobalGroupedByEntity = meta.story({
  args: { ...Global.input.args, groupBy: "table" },
})

GlobalGroupedByEntity.test(
  "should head each group with the kind of entity, and keep the name of each entity",
  async ({ canvas }) => {
    // Arrange - Given
    const names = [
      new RegExp(`Utilisateur\\s*${USER_HISTORY.length}$`, "u"),
      new RegExp(`Association\\s*${ASSOCIATION_HISTORY.length}$`, "u"),
    ]

    // Act - When
    const output = await Promise.all(
      names.map(async (name) => {
        return await canvas.findByRole("row", { name })
      }),
    )

    // Assert - Then
    for (const groupRow of output) {
      await expect(groupRow).toBeVisible()
    }
    await expect(canvas.getAllByRole("link", { name: USER_AUDE_MOCK.displayName })).toHaveLength(
      USER_HISTORY.length,
    )
  },
)

export const GroupedByField = meta.story({
  args: { groupBy: "field" },
})

GroupedByField.test("should head each group with the name of the field", async ({ canvas }) => {
  // Arrange - Given
  const name = /SIRET\s*1$/u

  // Act - When
  const output = await canvas.findByRole("row", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const EveryFilter = meta.story({
  args: {
    filters: { table: null, action: ["update"], field: ["name"], modifiedBy: [USER_MINA_MOCK.id] },
    modifiedAtRange: [CalendarDayZod.parse("2026-12-01"), CalendarDayZod.parse("2026-12-31")],
    hasActiveFilters: true,
  },
})

EveryFilter.test(
  "should clear every filter on reset",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: "Réinitialiser" }))

    // Assert - Then
    await expect(args.onFiltersChange).toHaveBeenCalledWith(FILTERS_CLEARED)
    await expect(args.onModifiedAtRangeChange).toHaveBeenCalledWith(MODIFIED_AT_RANGE_CLEARED)
  },
)

export const Empty = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]) },
})

Empty.test("should tell that nothing is recorded yet", async ({ canvas }) => {
  // Arrange - Given
  const name = "Aucune donnée disponible."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})
