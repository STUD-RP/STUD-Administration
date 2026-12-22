import type { AssociationSummary } from "@repo/models/Association"
import type {
  AuthState,
  UserGroupableField,
  UserSearchFilters,
  UserSearchQuery,
  UserSortableField,
} from "@repo/models/AuthUser"
import type { CalendarDayRange } from "@repo/models/Entity"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useCallback, useMemo } from "react"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useDataWithPagination } from "../../../../DataDisplay/Search/useDataWithPagination.ts"
import { useSearchNavigate } from "../../../../DataDisplay/Search/useSearchNavigate.ts"
import { useSearchableCombobox } from "../../../../Design/Combobox/useSearchableCombobox.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { UserSearchHeader } from "./UserSearchHeader.tsx"
import { UserSearchUI } from "./UserSearchUI.tsx"

const ASSOCIATION_IDS_EMPTY: Array<AssociationSummary["id"]> = []

const getAssociationId = (association: AssociationSummary): AssociationSummary["id"] => {
  return association.id
}

const FILTERS_CLEARED: UserSearchFilters & Pick<UserSearchQuery, "createdAtFrom" | "createdAtTo"> =
  { role: null, associationIds: null, createdAtFrom: null, createdAtTo: null }

export interface UserSearchProps {
  search: UserSearchQuery
  auth: Pick<AuthState, "authorization" | "user">
}

export const UserSearch: React.FC<UserSearchProps> = (props) => {
  const { search, auth } = props
  const t = useTranslations()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const { goToPage, onQueryChange, onSortChange, onGroupByChange, setSearch } = useSearchNavigate<
    UserSortableField,
    UserGroupableField
  >()

  const filters = useMemo((): UserSearchFilters => {
    return { role: search.role, associationIds: search.associationIds }
  }, [search.role, search.associationIds])

  const createdAtRange = useMemo((): CalendarDayRange => {
    return [search.createdAtFrom, search.createdAtTo]
  }, [search.createdAtFrom, search.createdAtTo])

  const onCreatedAtRangeChange = useCallback(
    (nextCreatedAtRange: CalendarDayRange): void => {
      const [createdAtFrom, createdAtTo] = nextCreatedAtRange
      setSearch({ createdAtFrom, createdAtTo })
    },
    [setSearch],
  )

  const hasActiveFilters =
    search.role != null ||
    search.associationIds != null ||
    search.createdAtFrom != null ||
    search.createdAtTo != null

  const headers = { authorization: auth.authorization }

  const userSearchQuery = useQuery(
    apiClientQuery.user.search.queryOptions({ input: { headers, query: search } }),
  )
  const { items, paginationInformation } = useDataWithPagination({
    data: userSearchQuery.data,
    page: search.page,
  })

  const associationFilter = useSearchableCombobox({
    queryKey: apiClientQuery.user.getFilterValues.queryKey({ input: { headers, query: {} } }),
    queryPage: async ({ searchValue, page, signal }) => {
      return await apiClientQuery.user.getFilterValues.call(
        { headers, query: { query: searchValue, page } },
        { signal },
      )
    },
    querySelectedItems: async ({ values, signal }) => {
      const selectedAssociations = await apiClientQuery.user.getFilterValues.call(
        { headers, query: { values } },
        { signal },
      )
      return selectedAssociations.items
    },
    getItemValue: getAssociationId,
    selectedValues: search.associationIds ?? ASSOCIATION_IDS_EMPTY,
    isEnabled: true,
  })

  const userUpdateRoleMutation = useMutation(apiClientQuery.user.updateRole.mutationOptions())

  return (
    <>
      <Header
        title={t("User.labelPlural")}
        content={
          <UserSearchHeader
            query={search.query}
            onQueryChange={onQueryChange}
            filters={filters}
            onFiltersChange={setSearch}
            createdAtRange={createdAtRange}
            onCreatedAtRangeChange={onCreatedAtRangeChange}
            associationFilter={associationFilter}
          />
        }
      />
      <UserSearchUI
        items={items}
        authenticatedUser={auth.user}
        paginationInformation={paginationInformation}
        isLoading={userSearchQuery.isPending}
        isError={userSearchQuery.isError}
        query={search.query}
        hasActiveFilters={hasActiveFilters}
        onFiltersReset={() => {
          setSearch(FILTERS_CLEARED)
        }}
        sortBy={search.sortBy}
        sortDirection={search.sortDirection}
        onSortChange={onSortChange}
        groupBy={search.groupBy}
        onGroupByChange={onGroupByChange}
        goToPage={goToPage}
        isRoleUpdating={userUpdateRoleMutation.isPending}
        onRoleUpdate={async (userUpdateRole) => {
          return await handleAsync({
            success: t("User.updateRole.success"),
            handle: async () => {
              await userUpdateRoleMutation.mutateAsync({ headers, body: userUpdateRole })
              await queryClient.invalidateQueries({ queryKey: apiClientQuery.user.search.key() })
            },
          })
        }}
      />
    </>
  )
}
