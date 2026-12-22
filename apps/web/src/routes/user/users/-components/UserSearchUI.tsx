import type {
  UserGroupableField,
  UserInfo,
  UserSearchItem,
  UserSearchQuery,
  UserSortableField,
} from "@repo/models/AuthUser"
import { USER_GROUPABLE_FIELDS, USER_SORTABLE_FIELDS } from "@repo/models/AuthUser"
import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import { getCanonicalSet } from "@repo/models/Entity"
import { getTimezoneLabel, I18N_LOCALE_LABELS } from "@repo/models/I18n"
import { Link } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { DateDisplay } from "../../../../DataDisplay/DateDisplay/DateDisplay.tsx"
import type { SearchColumn } from "../../../../DataDisplay/Search/Search.ts"
import {
  SearchActionGroup,
  SearchActionsContainer,
  SearchMainLayout,
} from "../../../../DataDisplay/Search/SearchActionsContainer.tsx"
import { SearchProvider } from "../../../../DataDisplay/Search/SearchContext.tsx"
import type { SearchEmptyProps } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchEmpty } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchPagination } from "../../../../DataDisplay/Search/SearchPagination.tsx"
import { SearchTable } from "../../../../DataDisplay/Search/SearchTable.tsx"
import { useSearchGrouping } from "../../../../DataDisplay/Search/useSearchGrouping.ts"
import { useSearchSort } from "../../../../DataDisplay/Search/useSearchSort.ts"
import { Button } from "../../../../Design/Button/Button.tsx"
import { UserAssociationsBadges } from "./UserAssociationsBadges.tsx"
import { UserLastConnection } from "./UserLastConnection.tsx"
import { UserRoleBadge } from "../../../../DataDisplay/AuthUser/UserRoleBadge/UserRoleBadge.tsx"

const INITIAL_COLUMN_VISIBILITY = { i18nLocale: false, timezone: false }

const getAssociationsGroupKey = (user: UserSearchItem): string | null => {
  if (user.role === "superAdministrator") {
    return user.role
  }
  if (user.associations.length <= 0) {
    return null
  }
  return getCanonicalSet(
    user.associations.map((association) => {
      return association.id
    }),
  ).join(",")
}

export interface UserSearchUIProps {
  items: UserSearchItem[]
  authenticatedUser: Pick<UserInfo, "role">

  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean

  query: UserSearchQuery["query"]
  hasActiveFilters: boolean
  onFiltersReset: SearchEmptyProps["onFiltersReset"]

  sortBy: UserSortableField
  sortDirection: SortDirection
  onSortChange: (sort: { sortBy: UserSortableField; sortDirection: SortDirection }) => void

  groupBy: UserGroupableField | null
  onGroupByChange: (groupBy: UserGroupableField | null) => void

  goToPage: (page: number) => void | Promise<void>
}

export const UserSearchUI: React.FC<UserSearchUIProps> = (props) => {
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

  const columns = useMemo((): Array<SearchColumn<UserSearchItem>> => {
    return [
      {
        accessorKey: "displayName",
        header: t("User.displayName.label"),
        cell: ({ row, getValue }) => {
          return (
            <Button variant="link" asChild>
              <Link to="/user/users/$userId" params={{ userId: row.original.id }}>
                {getValue<UserSearchItem["displayName"]>()}
              </Link>
            </Button>
          )
        },
      },
      {
        accessorKey: "email",
        header: t("User.email.label"),
      },
      {
        accessorKey: "role",
        header: t("User.role.label"),
        cell: ({ getValue }) => {
          return <UserRoleBadge role={getValue<UserSearchItem["role"]>()} />
        },
      },
      {
        id: "associations",
        accessorFn: getAssociationsGroupKey,
        header: t("User.associations.label"),
        cell: ({ row }) => {
          return <UserAssociationsBadges user={row.original} />
        },
      },
      {
        accessorKey: "i18nLocale",
        header: t("i18n.language"),
        cell: ({ getValue }) => {
          return I18N_LOCALE_LABELS[getValue<UserSearchItem["i18nLocale"]>()]
        },
      },
      {
        accessorKey: "timezone",
        header: t("User.timezone.label"),
        cell: ({ getValue }) => {
          return getTimezoneLabel(getValue<UserSearchItem["timezone"]>())
        },
      },
      {
        accessorKey: "createdAt",
        header: t("User.createdAt.label"),
        cell: ({ getValue }) => {
          return (
            <DateDisplay value={getValue<UserSearchItem["createdAt"]>()} variant="dateShortMonth" />
          )
        },
      },
      {
        accessorKey: "lastConnection",
        header: t("User.lastConnection.label"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return (
            <UserLastConnection lastConnection={getValue<UserSearchItem["lastConnection"]>()} />
          )
        },
      },
    ]
  }, [t])

  const sort = useSearchSort({
    sortableColumnIds: USER_SORTABLE_FIELDS,
    sortBy,
    sortDirection,
    onSortChange,
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: USER_GROUPABLE_FIELDS,
    groupBy,
    onGroupByChange,
  })

  return (
    <SearchMainLayout>
      <SearchProvider
        preferencesKey="user.search.preferences"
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
              <Button className="shrink-0 gap-0 px-1.5 sm:gap-2 sm:px-4" asChild>
                <Link to="/user/users/create">
                  <Plus size={18} />
                  <span className="sr-only whitespace-nowrap sm:not-sr-only">
                    {t("User.create.title")}
                  </span>
                </Link>
              </Button>
            ) : (
              <></>
            )}
          </SearchActionGroup>
        </SearchActionsContainer>
      </SearchProvider>
    </SearchMainLayout>
  )
}
