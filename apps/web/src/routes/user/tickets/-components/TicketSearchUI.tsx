import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import type {
  Ticket,
  TicketGroupableField,
  TicketSearchQuery,
  TicketSortableField,
} from "@repo/models/Ticket"
import { TICKET_GROUPABLE_FIELDS, TICKET_SORTABLE_FIELDS } from "@repo/models/Ticket"
import { Link } from "@tanstack/react-router"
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
import { SearchCreateLink } from "../../../../DataDisplay/Search/SearchCreateLink.tsx"
import type { SearchEmptyProps } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchEmpty } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchPagination } from "../../../../DataDisplay/Search/SearchPagination.tsx"
import { SearchTable } from "../../../../DataDisplay/Search/SearchTable.tsx"
import { useSearchGrouping } from "../../../../DataDisplay/Search/useSearchGrouping.ts"
import { useSearchSort } from "../../../../DataDisplay/Search/useSearchSort.ts"
import { TicketStatusBadge } from "../../../../DataDisplay/Ticket/TicketStatusBadge/TicketStatusBadge.tsx"
import { Button } from "../../../../Design/Button/Button.tsx"
import { TicketAuthorDisplay } from "./TicketAuthorDisplay.tsx"
import { TicketPriorityBadge } from "./TicketPriorityBadge.tsx"

const INITIAL_COLUMN_VISIBILITY = { author: false, createdAt: false }

export interface TicketSearchUIProps {
  items: Ticket[]

  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean

  query: TicketSearchQuery["query"]
  hasActiveFilters: boolean
  onFiltersReset: SearchEmptyProps["onFiltersReset"]

  sortBy: TicketSortableField
  sortDirection: SortDirection
  onSortChange: (sort: { sortBy: TicketSortableField; sortDirection: SortDirection }) => void

  groupBy: TicketGroupableField | null
  onGroupByChange: (groupBy: TicketGroupableField | null) => void

  goToPage: (page: number) => void | Promise<void>
}

export const TicketSearchUI: React.FC<TicketSearchUIProps> = (props) => {
  const {
    items,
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

  const columns = useMemo((): Array<SearchColumn<Ticket>> => {
    return [
      {
        accessorKey: "subject",
        header: t("Ticket.subject.label"),
        enableGrouping: false,
        cell: ({ row, getValue }) => {
          return (
            <Button variant="link" className="inline-block text-left align-bottom" asChild>
              <Link to="/user/tickets/$ticketId" params={{ ticketId: row.original.id }}>
                {getValue<Ticket["subject"]>()}
              </Link>
            </Button>
          )
        },
      },
      {
        id: "association",
        accessorFn: (ticket) => {
          return ticket.association.name
        },
        header: t("Ticket.association.label"),
      },
      {
        accessorKey: "status",
        header: t("Ticket.status.label"),
        cell: ({ getValue }) => {
          return <TicketStatusBadge status={getValue<Ticket["status"]>()} />
        },
      },
      {
        accessorKey: "priority",
        header: t("Ticket.priority.label"),
        cell: ({ getValue }) => {
          return <TicketPriorityBadge priority={getValue<Ticket["priority"]>()} />
        },
      },
      {
        accessorKey: "category",
        header: t("Ticket.category.label"),
        cell: ({ getValue }) => {
          return t(`Ticket.category.values.${getValue<Ticket["category"]>()}`)
        },
      },
      {
        accessorKey: "author",
        header: t("Ticket.author.label"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return <TicketAuthorDisplay author={getValue<Ticket["author"]>()} />
        },
      },
      {
        accessorKey: "createdAt",
        header: t("Ticket.createdAt"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return (
            <DateDisplay value={getValue<Ticket["createdAt"]>()} variant="dateTimeShortMonth" />
          )
        },
      },
      {
        accessorKey: "lastMessageAt",
        header: t("Ticket.lastMessageAt"),
        enableGrouping: false,
        cell: ({ getValue }) => {
          return (
            <DateDisplay value={getValue<Ticket["lastMessageAt"]>()} variant="dateTimeShortMonth" />
          )
        },
      },
    ]
  }, [t])

  const sort = useSearchSort({
    sortableColumnIds: TICKET_SORTABLE_FIELDS,
    sortBy,
    sortDirection,
    onSortChange,
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: TICKET_GROUPABLE_FIELDS,
    groupBy,
    onGroupByChange,
  })

  return (
    <SearchMainLayout>
      <SearchProvider
        preferencesKey="ticket.search.preferences"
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
            <SearchCreateLink to="/user/tickets/create" label={t("Ticket.create.title")} />
          </SearchActionGroup>
        </SearchActionsContainer>
      </SearchProvider>
    </SearchMainLayout>
  )
}
