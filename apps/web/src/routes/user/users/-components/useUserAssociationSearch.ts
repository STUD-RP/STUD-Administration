import type { AssociationSummary } from "@repo/models/Association"
import type { AuthState } from "@repo/models/AuthUser"
import { apiClientQuery } from "../../../../configuration.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"
import { useInfiniteSearch } from "../../../../Hook/useInfiniteSearch.ts"

export interface UseUserAssociationSearchInput {
  auth: Pick<AuthState, "authorization" | "user">
}

export const useUserAssociationSearch = (
  input: UseUserAssociationSearchInput,
): UseInfiniteSearchOutput<AssociationSummary> => {
  const { auth } = input
  const headers = { authorization: auth.authorization }

  return useInfiniteSearch({
    queryKey: apiClientQuery.user.getFilterValues.queryKey({ input: { headers, query: {} } }),
    queryPage: async ({ searchValue, page, signal }) => {
      return await apiClientQuery.user.getFilterValues.call(
        { headers, query: { query: searchValue, page } },
        { signal },
      )
    },
    isEnabled: auth.user.role === "superAdministrator",
  })
}
