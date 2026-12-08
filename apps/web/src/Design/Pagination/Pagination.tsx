import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import type { PaginationInformation } from "@repo/models/Entity"
import { useFormatter, useTranslations } from "use-intl"
import { Button } from "../Button/Button.tsx"
import { Skeleton } from "../Skeleton/Skeleton.tsx"
import { TooltipHelper } from "../Tooltip/Tooltip.tsx"
import { classNames } from "../../configuration.ts"

export interface PaginationProps {
  className?: string
  isLoading?: boolean
  paginationInformation: PaginationInformation
  selectedCount?: number
  selectionSlot?: React.ReactNode
  goToPage?: (page: number) => void | Promise<void>
}
export const Pagination: React.FC<PaginationProps> = (props) => {
  const {
    className,
    isLoading = false,
    paginationInformation,
    selectedCount = 0,
    selectionSlot,
    goToPage,
  } = props
  const t = useTranslations()
  const format = useFormatter()

  const { page, totalItems, itemsLength, itemsPerPage } = paginationInformation

  const pagesCountRaw = Math.ceil(totalItems / itemsPerPage)
  const pagesCount = Number.isNaN(pagesCountRaw) ? 0 : pagesCountRaw
  const hasMore = totalItems > itemsLength

  const previousPage = page > 1 ? page - 1 : 1
  const nextPage = page < pagesCount ? page + 1 : pagesCount

  const canGoToPreviousPage = page > 1
  const canGoToNextPage = page < pagesCount

  return (
    <div className={classNames("flex items-center justify-center gap-2 sm:gap-4", className)}>
      <div className="flex shrink-0 items-center justify-center gap-2 sm:gap-4">
        {page === 1 && (pagesCount === 1 || pagesCount === 0) ? (
          <></>
        ) : (
          <>
            <TooltipHelper label={t("data.pagination.firstPage")}>
              <Button
                variant="subtle"
                className="hidden p-1 sm:inline-flex sm:h-9 sm:px-3"
                disabled={!canGoToPreviousPage || !hasMore || isLoading}
                onClick={async () => {
                  await goToPage?.(1)
                }}
                aria-label={t("data.pagination.firstPage")}
              >
                <ChevronsLeft className="size-4" />
              </Button>
            </TooltipHelper>

            <TooltipHelper label={t("data.pagination.previousPage")}>
              <Button
                variant="subtle"
                className="p-1 sm:h-9 sm:px-3"
                disabled={!canGoToPreviousPage || !hasMore || isLoading}
                onClick={async () => {
                  await goToPage?.(previousPage)
                }}
                aria-label={t("data.pagination.previousPage")}
              >
                <ChevronLeft className="size-4" />
              </Button>
            </TooltipHelper>
          </>
        )}
      </div>

      <div className="flex min-w-0 flex-col items-center justify-center gap-2 text-xs whitespace-nowrap sm:text-sm">
        {isLoading ? (
          <>
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
          </>
        ) : (
          <>
            {page === 1 && (pagesCount === 1 || pagesCount === 0) ? (
              <></>
            ) : (
              <div className="text-center">
                {t("data.pagination.pageOf", {
                  page: pagesCount === 0 && page === 1 ? 0 : page,
                  pagesCount,
                })}
              </div>
            )}
            <div className="text-center">
              {selectedCount === 0 ? "" : `${format.number(selectedCount)} / `}
              {t("data.pagination.totalItems", { totalItems })}
            </div>

            {selectionSlot}
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-center gap-2 sm:gap-4">
        {page === 1 && (pagesCount === 1 || pagesCount === 0) ? (
          <></>
        ) : (
          <>
            <TooltipHelper label={t("data.pagination.nextPage")}>
              <Button
                variant="subtle"
                className="p-1 sm:h-9 sm:px-3"
                disabled={!canGoToNextPage || !hasMore || isLoading}
                onClick={async () => {
                  await goToPage?.(nextPage)
                }}
                aria-label={t("data.pagination.nextPage")}
              >
                <ChevronRight className="size-4" />
              </Button>
            </TooltipHelper>

            <TooltipHelper label={t("data.pagination.lastPage")}>
              <Button
                variant="subtle"
                className="hidden p-1 sm:inline-flex sm:h-9 sm:px-3"
                disabled={!canGoToNextPage || !hasMore || isLoading}
                onClick={async () => {
                  await goToPage?.(pagesCount)
                }}
                aria-label={t("data.pagination.lastPage")}
              >
                <ChevronsRight className="size-4" />
              </Button>
            </TooltipHelper>
          </>
        )}
      </div>
    </div>
  )
}
