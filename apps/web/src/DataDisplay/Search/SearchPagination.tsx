import type { PaginationInformation } from "@repo/models/Entity"
import { X } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../../Design/Button/Button.tsx"
import { Pagination } from "../../Design/Pagination/Pagination.tsx"
import { useSearch } from "./SearchContext.tsx"

export interface SearchPaginationProps {
  paginationInformation: PaginationInformation
  isLoading?: boolean
  goToPage?: (page: number) => void | Promise<void>
  selectedCount?: number
  onSelectionClear?: () => void
}
export const SearchPagination: React.FC<SearchPaginationProps> = (props) => {
  const { paginationInformation, isLoading = false, goToPage } = props
  const t = useTranslations()
  const { rowSelection, setRowSelection } = useSearch()

  const selectedCount = props.selectedCount ?? Object.values(rowSelection).filter(Boolean).length
  const onSelectionClear =
    props.onSelectionClear ??
    ((): void => {
      setRowSelection({})
    })

  return (
    <Pagination
      className="min-w-0 flex-1 lg:w-1/3 lg:flex-none"
      paginationInformation={paginationInformation}
      selectedCount={selectedCount}
      selectionSlot={
        selectedCount === 0 ? (
          <></>
        ) : (
          <Button
            variant="ghost"
            type="button"
            className="h-auto shrink-0 gap-1 px-1.5 py-1 whitespace-nowrap sm:gap-2"
            onClick={onSelectionClear}
          >
            <X size={14} />
            {t("data.selection.clear")}
          </Button>
        )
      }
      goToPage={goToPage}
      isLoading={isLoading}
    />
  )
}
