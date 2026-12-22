import type { AssociationSummary } from "@repo/models/Association"
import type {
  TicketCategory,
  TicketPriority,
  TicketSearchFilters,
  TicketSearchQuery,
  TicketStatus,
} from "@repo/models/Ticket"
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES } from "@repo/models/Ticket"
import { Link } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import type { SearchFilter } from "../../../../DataDisplay/Search/SearchFilters.tsx"
import { SearchHeader } from "../../../../DataDisplay/Search/SearchHeader.tsx"
import { TicketStatusBadge } from "../../../../DataDisplay/Ticket/TicketStatusBadge/TicketStatusBadge.tsx"
import { Button } from "../../../../Design/Button/Button.tsx"
import type { UseSearchableComboboxOutput } from "../../../../Design/Combobox/useSearchableCombobox.ts"
import { TicketPriorityBadge } from "./TicketPriorityBadge.tsx"

export const TICKET_FILTERS_CLEARED: TicketSearchFilters = {
  status: null,
  category: null,
  priority: null,
  associationIds: null,
}

export interface TicketSearchHeaderProps {
  query: TicketSearchQuery["query"]
  onQueryChange: (query: string | null) => void

  filters: TicketSearchFilters
  onFiltersChange: (filters: TicketSearchFilters) => void

  associationFilter: UseSearchableComboboxOutput<AssociationSummary>
}

export const TicketSearchHeader: React.FC<TicketSearchHeaderProps> = (props) => {
  const { query, onQueryChange, filters, onFiltersChange, associationFilter } = props
  const t = useTranslations()

  const searchFilters = useMemo((): SearchFilter[] => {
    return [
      {
        id: "status",
        label: t("Ticket.status.label"),
        data: TICKET_STATUSES.map((status) => {
          return {
            value: status,
            label: t(`Ticket.status.values.${status}`),
            display: <TicketStatusBadge status={status} />,
          }
        }),
        selectedValues: filters.status ?? [],
        onSelect: (status) => {
          onFiltersChange({ ...filters, status: status as TicketStatus[] })
        },
      },
      {
        id: "priority",
        label: t("Ticket.priority.label"),
        data: TICKET_PRIORITIES.map((priority) => {
          return {
            value: priority,
            label: t(`Ticket.priority.values.${priority}`),
            display: <TicketPriorityBadge priority={priority} />,
          }
        }),
        selectedValues: filters.priority ?? [],
        onSelect: (priority) => {
          onFiltersChange({ ...filters, priority: priority as TicketPriority[] })
        },
      },
      {
        id: "category",
        label: t("Ticket.category.label"),
        data: TICKET_CATEGORIES.map((category) => {
          return { value: category, label: t(`Ticket.category.values.${category}`) }
        }),
        selectedValues: filters.category ?? [],
        onSelect: (category) => {
          onFiltersChange({ ...filters, category: category as TicketCategory[] })
        },
      },
      {
        id: "associationIds",
        label: t("Ticket.association.label"),
        data: associationFilter.items.map((association) => {
          return { value: association.id, label: association.name }
        }),
        selectedValues: filters.associationIds ?? [],
        onSelect: (associationIds) => {
          onFiltersChange({ ...filters, associationIds })
        },
        search: associationFilter.search,
        onOpenChange: associationFilter.onOpenChange,
      },
    ]
  }, [filters, onFiltersChange, t, associationFilter])

  return (
    <>
      <SearchHeader
        query={query}
        onQueryChange={onQueryChange}
        queryPlaceholder={t("Ticket.searchPlaceholder")}
        filters={searchFilters}
        onFiltersReset={() => {
          onFiltersChange(TICKET_FILTERS_CLEARED)
        }}
      />

      <Button asChild className="h-10 shrink-0 px-2 sm:px-4">
        <Link to="/user/tickets/create" aria-label={t("Ticket.create.title")}>
          <Plus size={18} />
          <span className="hidden sm:inline">{t("Ticket.create.title")}</span>
        </Link>
      </Button>
    </>
  )
}
