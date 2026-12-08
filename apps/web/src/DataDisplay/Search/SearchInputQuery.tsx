import { Search, X } from "lucide-react"
import { useEffect, useEffectEvent, useState } from "react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { Button } from "../../Design/Button/Button.tsx"
import { FormInput } from "../../Design/Form/FormInput.tsx"
import { TooltipHelper } from "../../Design/Tooltip/Tooltip.tsx"
import { useDebounce } from "../../Hook/useDebounce.ts"

export interface SearchInputQueryProps {
  query?: string | null
  onQueryChange: (query: string | null) => void
  placeholder?: string
  className?: string
}
export const SearchInputQuery: React.FC<SearchInputQueryProps> = (props) => {
  const { query, onQueryChange, placeholder, className } = props
  const t = useTranslations()
  const placeholderText = placeholder ?? t("data.search.placeholder")

  const appliedQuery = query ?? ""
  const [typedQuery, setTypedQuery] = useState(appliedQuery)
  const { value: debouncedQuery } = useDebounce({ value: typedQuery })

  const [lastAppliedQuery, setLastAppliedQuery] = useState(appliedQuery)
  if (appliedQuery !== lastAppliedQuery) {
    setLastAppliedQuery(appliedQuery)
    setTypedQuery(appliedQuery)
  }

  const onQueryChangeEvent = useEffectEvent((nextQuery: string | null): void => {
    if (nextQuery !== (query ?? null)) {
      onQueryChange(nextQuery)
    }
  })

  useEffect(() => {
    const trimmedQuery = debouncedQuery.trim()
    onQueryChangeEvent(trimmedQuery.length <= 0 ? null : trimmedQuery)
  }, [debouncedQuery])

  return (
    <div className={classNames("relative flex min-w-0 items-center", className)}>
      <Search
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute left-2 text-primary sm:left-3"
      />

      <FormInput
        type="search"
        value={typedQuery}
        aria-label={placeholderText}
        placeholder={placeholderText}
        className="h-10 min-w-0 border-primary pr-8 pl-8 ring-1 ring-primary focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/50 sm:px-10"
        onChange={(event) => {
          setTypedQuery(event.target.value)
        }}
      />

      {typedQuery.length > 0 ? (
        <TooltipHelper label={t("data.search.clear")}>
          <Button
            variant="ghost"
            type="button"
            aria-label={t("data.search.clear")}
            className="absolute right-2 px-1 py-0"
            onClick={() => {
              setTypedQuery("")
              onQueryChange(null)
            }}
          >
            <X size={16} />
          </Button>
        </TooltipHelper>
      ) : (
        <></>
      )}
    </div>
  )
}
