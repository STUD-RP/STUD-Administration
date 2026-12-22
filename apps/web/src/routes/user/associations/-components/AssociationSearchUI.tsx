import type {
  Association,
  AssociationGroupableField,
  AssociationSearchQuery,
  AssociationSortableField,
} from "@repo/models/Association"
import {
  ASSOCIATION_GROUPABLE_FIELDS,
  ASSOCIATION_SORTABLE_FIELDS,
  formatSIRET,
} from "@repo/models/Association"
import type { UserInfo } from "@repo/models/AuthUser"
import type { CountryISO } from "@repo/models/I18n"
import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import { Link } from "@tanstack/react-router"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { AssociationStatusBadge } from "../../../../DataDisplay/Association/AssociationStatusBadge/AssociationStatusBadge.tsx"
import type { SearchColumn } from "../../../../DataDisplay/Search/Search.ts"
import {
  SearchActionGroup,
  SearchActionsContainer,
  SearchMainLayout,
} from "../../../../DataDisplay/Search/SearchActionsContainer.tsx"
import { SearchProvider } from "../../../../DataDisplay/Search/SearchContext.tsx"
import { SearchCreateLink } from "../../../../DataDisplay/Search/SearchCreateLink.tsx"
import type { SearchEmptyProps } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchEmpty } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchPagination } from "../../../../DataDisplay/Search/SearchPagination.tsx"
import { SearchTable } from "../../../../DataDisplay/Search/SearchTable.tsx"
import { useSearchGrouping } from "../../../../DataDisplay/Search/useSearchGrouping.ts"
import { useSearchSort } from "../../../../DataDisplay/Search/useSearchSort.ts"
import { Button } from "../../../../Design/Button/Button.tsx"
import { CountryDisplay } from "../../../../i18n/CountryDisplay/CountryDisplay.tsx"
import { PercentDisplay } from "../../../../i18n/PercentDisplay/PercentDisplay.tsx"
import { PriceDisplay } from "../../../../i18n/PriceDisplay/PriceDisplay.tsx"

const INITIAL_COLUMN_VISIBILITY = { slug: false, addressCity: false, hostingFee: false }

export interface AssociationSearchUIProps {
  items: Association[]
  authenticatedUser: Pick<UserInfo, "role">

  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean

  query: AssociationSearchQuery["query"]
  hasActiveFilters: boolean
  onFiltersReset: SearchEmptyProps["onFiltersReset"]

  sortBy: AssociationSortableField
  sortDirection: SortDirection
  onSortChange: (sort: { sortBy: AssociationSortableField; sortDirection: SortDirection }) => void

  groupBy: AssociationGroupableField | null
  onGroupByChange: (groupBy: AssociationGroupableField | null) => void

  goToPage: (page: number) => void | Promise<void>
}

export const AssociationSearchUI: React.FC<AssociationSearchUIProps> = (props) => {
  const {
    items,
    authenticatedUser,
    paginationInformation,
    isLoading,
    isError,
    query,
    hasActiveFilters,
    onFiltersReset,
    sortBy,
    sortDirection,
    onSortChange,
    groupBy,
    onGroupByChange,
    goToPage,
  } = props
  const t = useTranslations()

  const columns = useMemo((): Array<SearchColumn<Association>> => {
    return [
      {
        accessorKey: "name",
        header: t("Association.name.label"),
        cell: ({ row, getValue }) => {
          return (
            <Button variant="link" className="inline-block text-left align-bottom" asChild>
              <Link
                to="/user/associations/$associationId"
                params={{ associationId: row.original.id }}
              >
                {getValue<Association["name"]>()}
              </Link>
            </Button>
          )
        },
      },
      {
        accessorKey: "slug",
        header: t("Association.slug.label"),
      },
      {
        accessorKey: "status",
        header: t("Association.status.label"),
        cell: ({ getValue }) => {
          return <AssociationStatusBadge status={getValue<Association["status"]>()} />
        },
      },
      {
        accessorKey: "siret",
        header: t("Association.siret.label"),
        cell: ({ getValue }) => {
          const siret = getValue<Association["siret"]>()
          return siret == null ? <></> : <span className="tabular-nums">{formatSIRET(siret)}</span>
        },
      },
      {
        id: "address",
        accessorFn: (association) => {
          const { address } = association
          return address == null ? null : `${address.street}, ${address.zipCode} ${address.city}`
        },
        header: t("Association.address.label"),
        enableGrouping: false,
      },
      {
        id: "addressCity",
        accessorFn: (association) => {
          return association.address?.city ?? null
        },
        header: t("Association.address.city"),
      },
      {
        id: "addressCountryISO",
        accessorFn: (association) => {
          return association.address?.countryISO ?? null
        },
        header: t("Association.address.countryISO"),
        cell: ({ getValue }) => {
          const countryISO = getValue<CountryISO | null>()
          return countryISO == null ? <></> : <CountryDisplay countryISO={countryISO} />
        },
      },
      {
        accessorKey: "membershipFee",
        header: t("Association.membershipFee.label"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return <PriceDisplay price={getValue<Association["membershipFee"]>()} />
        },
      },
      {
        accessorKey: "commissionRate",
        header: t("Association.commissionRate.label"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return <PercentDisplay ratio={getValue<Association["commissionRate"]>()} />
        },
      },
      {
        accessorKey: "hostingFee",
        header: t("Association.hostingFee.label"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return <PriceDisplay price={getValue<Association["hostingFee"]>()} />
        },
      },
    ]
  }, [t])

  const sort = useSearchSort({
    sortableColumnIds: ASSOCIATION_SORTABLE_FIELDS,
    sortBy,
    sortDirection,
    onSortChange,
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: ASSOCIATION_GROUPABLE_FIELDS,
    groupBy,
    onGroupByChange,
  })

  return (
    <SearchMainLayout>
      <SearchProvider
        preferencesKey="association.search.preferences"
        columns={columns}
        initialColumnVisibility={INITIAL_COLUMN_VISIBILITY}
        sort={sort}
        grouping={grouping}
        paginationInformation={paginationInformation}
        isLoading={isLoading}
        isError={isError}
      >
        <SearchTable
          items={items}
          columns={columns}
          emptyState={
            <SearchEmpty
              query={query}
              hasActiveFilters={hasActiveFilters}
              onFiltersReset={onFiltersReset}
            />
          }
        />

        <SearchActionsContainer>
          <SearchActionGroup />

          <SearchPagination
            paginationInformation={paginationInformation}
            isLoading={isLoading}
            goToPage={goToPage}
          />

          <SearchActionGroup>
            {authenticatedUser.role === "superAdministrator" ? (
              <SearchCreateLink
                to="/user/associations/create"
                label={t("Association.create.action")}
              />
            ) : (
              <></>
            )}
          </SearchActionGroup>
        </SearchActionsContainer>
      </SearchProvider>
    </SearchMainLayout>
  )
}
