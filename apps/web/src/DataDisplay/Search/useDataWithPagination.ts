import type { DataWithPagination, PaginationInformation } from "@repo/models/Entity"
import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"

export interface UseDataWithPaginationInput<Items extends unknown[]> {
  data?: DataWithPagination<Items>
  page: PaginationInformation["page"]
}

export interface UseDataWithPaginationOutput<Items extends unknown[]> {
  items: Items
  paginationInformation: PaginationInformation
}

export const useDataWithPagination = <Items extends unknown[]>(
  input: UseDataWithPaginationInput<Items>,
): UseDataWithPaginationOutput<Items> => {
  const { data, page } = input

  const items = (data?.items ?? []) as Items
  const totalItems = data?.totalItems ?? items.length

  const paginationInformation: PaginationInformation = {
    page,
    totalItems,
    itemsPerPage: data?.perPage ?? PAGINATION_PER_PAGE_DEFAULT,
    itemsLength: items.length,
  }

  return {
    items,
    paginationInformation,
  }
}
