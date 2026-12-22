import type { SortDirection } from "@repo/models/Entity"
import { ArrowDown, ArrowUp } from "lucide-react"

export interface SearchSortIconProps {
  sortDirection: SortDirection
}
export const SearchSortIcon: React.FC<SearchSortIconProps> = (props) => {
  const { sortDirection } = props
  const Icon = sortDirection === "asc" ? ArrowUp : ArrowDown
  return <Icon size={14} className="shrink-0 text-primary" />
}
