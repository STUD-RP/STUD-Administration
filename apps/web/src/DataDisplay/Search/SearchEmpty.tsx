import type { SearchQuery } from "@repo/models/Entity"
import { SearchX } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../../Design/Button/Button.tsx"
import { DataEmpty } from "../../Design/DataEmpty/DataEmpty.tsx"
import { useSearch } from "./SearchContext.tsx"

export interface SearchEmptyProps {
  query: SearchQuery
  hasActiveFilters: boolean
  onFiltersReset: () => void
}
export const SearchEmpty: React.FC<SearchEmptyProps> = (props) => {
  const { query, hasActiveFilters, onFiltersReset } = props
  const t = useTranslations()
  const { paginationInformation } = useSearch()

  const isPageAfterLastOne = paginationInformation.totalItems > 0
  if (isPageAfterLastOne) {
    return <DataEmpty small title={t("data.pagination.empty")} />
  }

  if (hasActiveFilters) {
    return (
      <DataEmpty
        small
        icon={<SearchX className="size-8" />}
        title={t("data.filters.empty")}
        description={t("data.filters.emptyDescription")}
        action={
          <Button type="button" onClick={onFiltersReset}>
            {t("data.filters.reset")}
          </Button>
        }
      />
    )
  }

  if (query != null) {
    return (
      <DataEmpty
        small
        icon={<SearchX className="size-8" />}
        title={t("data.search.empty", { query })}
        description={t("data.search.emptyDescription")}
      />
    )
  }

  return <DataEmpty small />
}
