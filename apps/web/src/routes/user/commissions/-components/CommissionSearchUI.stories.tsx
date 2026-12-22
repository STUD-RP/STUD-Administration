import type { PaginationInformation } from "@repo/models/Entity"
import { PAGINATION_PER_PAGE_DEFAULT, SORT_DIRECTION_DEFAULT } from "@repo/models/Entity"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import type { CommissionSearchItem } from "@repo/models/Payment"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { CommissionSearchUI } from "./CommissionSearchUI.tsx"

const PREFERENCES_KEY = "commission.search.preferences"

const COMMISSION_CNAMUS: CommissionSearchItem = {
  id: ASSOCIATION_CNAMUS_MOCK.id,
  name: ASSOCIATION_CNAMUS_MOCK.name,
  status: ASSOCIATION_CNAMUS_MOCK.status,
  paymentsCount: 1204,
  paymentsTotal: { cents: 8412_50, currency: "EUR" },
  commissions: { cents: 378_56, currency: "EUR" },
  hostingFeeDue: { cents: 0, currency: "EUR" },
}
const COMMISSIONS: CommissionSearchItem[] = [
  COMMISSION_CNAMUS,
  {
    id: ASSOCIATION_ADECAWEB_MOCK.id,
    name: ASSOCIATION_ADECAWEB_MOCK.name,
    status: ASSOCIATION_ADECAWEB_MOCK.status,
    paymentsCount: 3,
    paymentsTotal: { cents: 45_00, currency: "EUR" },
    commissions: { cents: 2_02, currency: "EUR" },
    hostingFeeDue: { cents: 100_00, currency: "EUR" },
  },
]

const getPaginationInformation = (commissions: CommissionSearchItem[]): PaginationInformation => {
  return {
    page: 1,
    totalItems: commissions.length,
    itemsPerPage: PAGINATION_PER_PAGE_DEFAULT,
    itemsLength: commissions.length,
  }
}

const meta = preview.meta({
  title: "Payment/CommissionSearchUI",
  component: CommissionSearchUI,
  args: {
    year: 2025,
    items: COMMISSIONS,
    totals: {
      paymentsCount: 1207,
      paymentsTotal: { cents: 8457_50, currency: "EUR" },
      commissions: { cents: 380_58, currency: "EUR" },
      hostingFeeDue: { cents: 100_00, currency: "EUR" },
    },
    paginationInformation: getPaginationInformation(COMMISSIONS),
    isLoading: false,
    isError: false,
    query: null,
    sortBy: "name",
    sortDirection: SORT_DIRECTION_DEFAULT,
    onSortChange: fn(),
    goToPage: fn(),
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
    window.localStorage.removeItem(PREFERENCES_KEY)
    return () => {
      window.localStorage.removeItem(PREFERENCES_KEY)
    }
  },
})
export default meta

export const Commissions = meta.story({})

Commissions.test(
  "should show the transactions, the volume, the commissions and the hosting fee due of an association",
  async ({ canvas }) => {
    // Arrange - Given
    const row = await canvas.findByRole("row", { name: new RegExp(COMMISSION_CNAMUS.name, "u") })

    // Act - When
    const output = within(row)
      .getAllByRole("cell")
      .slice(1)
      .map((cell) => {
        return cell.textContent.replaceAll(/\s/gu, " ")
      })

    // Assert - Then
    const expected = ["CNAMUS", "Active", "1 204", "8 412,50 €", "378,56 €", "0,00 €"]
    await expect(output).toEqual(expected)
  },
)

Commissions.test(
  "should link each association to its summary of the same year",
  async ({ canvas, args }) => {
    // Arrange - Given
    const link = await canvas.findByRole("link", { name: COMMISSION_CNAMUS.name })

    // Act - When
    const output = link.getAttribute("href")

    // Assert - Then
    const expected = `/user/associations/${COMMISSION_CNAMUS.id}?tab=summary&year=${args.year}`
    await expect(output).toBe(expected)
  },
)

Commissions.test(
  "should show the totals over every association, not only those of the page",
  async ({ canvas }) => {
    // Arrange - Given
    const text = "380,58 €"

    // Act - When
    const output = await canvas.findByText(text)

    // Assert - Then
    await expect(output).toBeVisible()
  },
)

export const Loading = meta.story({
  args: {
    items: [],
    totals: undefined,
    paginationInformation: getPaginationInformation([]),
    isLoading: true,
  },
})

export const RequestError = meta.story({
  args: {
    items: [],
    totals: undefined,
    paginationInformation: getPaginationInformation([]),
    isError: true,
  },
})

RequestError.test("should tell that the commissions could not be loaded", async ({ canvas }) => {
  // Arrange - Given
  const name = "Une erreur s'est produite, veuillez réessayer plus tard."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
  await expect(canvas.queryByText("Volume", { selector: "dt" })).toBeNull()
})
