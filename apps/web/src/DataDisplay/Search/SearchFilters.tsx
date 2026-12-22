import type { CalendarDayRange } from "@repo/models/Entity"
import { ListFilter, RotateCcw } from "lucide-react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../../Design/Accordion/Accordion.tsx"
import { Button } from "../../Design/Button/Button.tsx"
import type { ComboboxDataItem, ComboboxSearch } from "../../Design/Combobox/Combobox.tsx"
import { Combobox } from "../../Design/Combobox/Combobox.tsx"
import { FormCheckbox } from "../../Design/Form/FormCheckbox.tsx"
import { FormDatePickerRange } from "../../Design/Form/FormDatePicker.tsx"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "../../Design/Popover/Popover.tsx"
import { TooltipInfo } from "../../Design/Tooltip/Tooltip.tsx"
import { FilterItemBoolean } from "./FilterItemBoolean.tsx"

export interface SearchFilter {
  id: string
  label: string
  data: readonly ComboboxDataItem[]

  selectedValues: string[]
  defaultValues?: string[]

  /**
   * Renders the "Tous / Oui / Non" buttons in place of the combobox, with `data` holding the positive value first and the negative value second.
   */
  isBoolean?: boolean

  isDisabled?: boolean

  onSelect: (values: string[]) => void

  /**
   * Set when the values are too many to load at once: the combobox searches and paginates them, and "select all" is not offered as only part of them is loaded.
   */
  search?: ComboboxSearch
  onOpenChange?: (isOpen: boolean) => void
}

export const getBooleanFilterValues = (values: readonly boolean[] | null | undefined): string[] => {
  return (values ?? []).map(String)
}

export const parseBooleanFilterValues = (values: string[]): boolean[] => {
  return values.map((value) => {
    return value === "true"
  })
}

export interface SearchFilterDateRange {
  id: string
  label: string

  value: CalendarDayRange

  onChange: (calendarDayRange: CalendarDayRange) => void
}

export interface SearchFilterCustom {
  id: string
  label: string

  isActive: boolean
  element: React.ReactNode

  onReset: () => void
}

export interface SearchFiltersProps {
  filters: SearchFilter[]

  dateRangeFilters?: SearchFilterDateRange[]
  customFilters?: SearchFilterCustom[]

  /**
   * Restores every filter at once, keyed by {@link SearchFilter.id}. Resetting cannot call each filter's own `onSelect` in turn, as they each apply their change on top of the same snapshot of the filters and would overwrite one another, leaving all but the last one untouched.
   */
  onReset?: (defaultValuesById: Record<SearchFilter["id"], string[]>) => void

  className?: string
}

const FILTER_VALUES_DEFAULT_EMPTY: string[] = []

const getSearchFilterDefaultValues = (filter: SearchFilter): string[] => {
  return filter.defaultValues ?? FILTER_VALUES_DEFAULT_EMPTY
}

/**
 * A filter is active as soon as it narrows the results down, its default included.
 */
const getIsSearchFilterActive = (filter: SearchFilter): boolean => {
  return filter.selectedValues.length > 0
}

/**
 * Only a filter that moved away from its default can be reset, so a search left untouched offers nothing to reset even though it filters on the defaults.
 */
const getIsSearchFilterResettable = (filter: SearchFilter): boolean => {
  if (filter.isDisabled ?? false) {
    return false
  }
  const defaultValues = getSearchFilterDefaultValues(filter)
  if (filter.selectedValues.length !== defaultValues.length) {
    return true
  }
  const selectedValues = new Set(filter.selectedValues)
  return !defaultValues.every((defaultValue) => {
    return selectedValues.has(defaultValue)
  })
}

const DATE_RANGE_FILTERS_DEFAULT_EMPTY: SearchFilterDateRange[] = []

const getIsSearchFilterDateRangeActive = (dateRangeFilter: SearchFilterDateRange): boolean => {
  const [firstDay, lastDay] = dateRangeFilter.value
  return firstDay != null || lastDay != null
}

const CUSTOM_FILTERS_DEFAULT_EMPTY: SearchFilterCustom[] = []

interface SearchFilterSectionProps extends React.PropsWithChildren {
  id: string
  label: string

  headerAction?: React.ReactNode
}

const SearchFilterSection: React.FC<SearchFilterSectionProps> = (props) => {
  const { id, label, headerAction, children } = props

  return (
    <AccordionItem value={id}>
      <div className="flex items-center gap-2 pt-2 pr-1 *:first:flex-1">
        <AccordionTrigger className="py-0">{label}</AccordionTrigger>

        {headerAction}
      </div>

      <AccordionContent className="flex flex-col gap-2 px-1 pt-1 pb-2">{children}</AccordionContent>
    </AccordionItem>
  )
}

export const SearchFilters: React.FC<SearchFiltersProps> = (props) => {
  const {
    filters,
    dateRangeFilters = DATE_RANGE_FILTERS_DEFAULT_EMPTY,
    customFilters = CUSTOM_FILTERS_DEFAULT_EMPTY,
    onReset,
    className,
  } = props
  const t = useTranslations()

  const activeDateRangeFilters = dateRangeFilters.filter((dateRangeFilter) => {
    return getIsSearchFilterDateRangeActive(dateRangeFilter)
  })
  const activeCustomFilters = customFilters.filter((customFilter) => {
    return customFilter.isActive
  })

  const activeFilterLabels = [
    ...filters
      .filter((filter) => {
        return getIsSearchFilterActive(filter)
      })
      .map((filter) => {
        return filter.label
      }),
    ...activeDateRangeFilters.map((dateRangeFilter) => {
      return dateRangeFilter.label
    }),
    ...activeCustomFilters.map((customFilter) => {
      return customFilter.label
    }),
  ]
  const hasActiveFilters = activeFilterLabels.length > 0

  const resettableFilters = filters.filter((filter) => {
    return getIsSearchFilterResettable(filter)
  })
  const hasResettableFilters =
    resettableFilters.length > 0 ||
    activeDateRangeFilters.length > 0 ||
    activeCustomFilters.length > 0

  const sectionIds = [
    ...dateRangeFilters.map((dateRangeFilter) => {
      return dateRangeFilter.id
    }),
    ...customFilters.map((customFilter) => {
      return customFilter.id
    }),
    ...filters.map((filter) => {
      return filter.id
    }),
  ]

  return (
    <Popover>
      <div className={classNames("flex shrink-0 items-center gap-1", className)}>
        <PopoverTrigger asChild>
          <Button
            variant={hasActiveFilters ? "primary" : "ghost"}
            type="button"
            className={classNames("h-10 shrink-0 px-2 font-normal sm:px-4", {
              "border-2 border-primary text-primary hover:bg-primary hover:text-white":
                !hasActiveFilters,
            })}
            aria-label={t("data.filters.title")}
          >
            <ListFilter size={18} />
            <span className="hidden sm:inline">{t("data.filters.title")}</span>
          </Button>
        </PopoverTrigger>

        {hasActiveFilters ? (
          <TooltipInfo
            accessibleName={t("data.filters.activeFields")}
            label={
              <div className="font-normal">
                <span className="font-semibold">{t("data.filters.activeFields")}</span>{" "}
                {activeFilterLabels.join(", ")}
              </div>
            }
          />
        ) : (
          <></>
        )}
      </div>

      <PopoverContent
        align="start"
        className="max-h-[calc(100dvh-200px)] w-[min(24rem,calc(100vw-2rem))] gap-3 overflow-y-auto"
        aria-label={t("data.filters.title")}
      >
        <PopoverHeader>
          <div className="flex items-center justify-between gap-2">
            <PopoverTitle className="flex min-w-0 items-center gap-2">
              <ListFilter size={16} className="shrink-0 text-primary" />
              {t("data.filters.title")}
            </PopoverTitle>

            {hasResettableFilters ? (
              <Button
                variant="ghost"
                type="button"
                className="shrink-0"
                onClick={() => {
                  for (const dateRangeFilter of activeDateRangeFilters) {
                    dateRangeFilter.onChange([null, null])
                  }
                  for (const customFilter of activeCustomFilters) {
                    customFilter.onReset()
                  }

                  if (onReset != null) {
                    onReset(
                      Object.fromEntries(
                        filters.map((filter) => {
                          return [filter.id, getSearchFilterDefaultValues(filter)]
                        }),
                      ),
                    )
                    return
                  }
                  for (const filter of resettableFilters) {
                    filter.onSelect(getSearchFilterDefaultValues(filter))
                  }
                }}
              >
                <RotateCcw size={14} />
                {t("actions.reset")}
              </Button>
            ) : (
              <></>
            )}
          </div>

          <PopoverDescription className="whitespace-nowrap">
            {t("data.filters.description")}
          </PopoverDescription>
        </PopoverHeader>

        <Accordion type="multiple" defaultValue={sectionIds}>
          {dateRangeFilters.map((dateRangeFilter) => {
            return (
              <SearchFilterSection
                key={dateRangeFilter.id}
                id={dateRangeFilter.id}
                label={dateRangeFilter.label}
              >
                <div className="flex items-center gap-2" id={dateRangeFilter.id}>
                  <FormDatePickerRange
                    value={dateRangeFilter.value}
                    onChange={async (calendarDayRange) => {
                      dateRangeFilter.onChange(calendarDayRange)
                    }}
                  />
                </div>
              </SearchFilterSection>
            )
          })}

          {customFilters.map((customFilter) => {
            return (
              <SearchFilterSection
                key={customFilter.id}
                id={customFilter.id}
                label={customFilter.label}
              >
                {customFilter.element}
              </SearchFilterSection>
            )
          })}

          {filters.map((filter) => {
            if (filter.isBoolean ?? false) {
              return (
                <SearchFilterSection key={filter.id} id={filter.id} label={filter.label}>
                  <FilterItemBoolean filter={filter} />
                </SearchFilterSection>
              )
            }

            const filterValues = filter.data.map((dataItem) => {
              return dataItem.value
            })

            const selectedValues = new Set(filter.selectedValues)
            const areAllSelected =
              filterValues.length > 0 &&
              filterValues.every((filterValue) => {
                return selectedValues.has(filterValue)
              })

            return (
              <SearchFilterSection
                key={filter.id}
                id={filter.id}
                label={filter.label}
                headerAction={
                  filter.search == null ? (
                    <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-content-secondary">
                      <FormCheckbox
                        checked={areAllSelected}
                        disabled={filter.isDisabled}
                        className="size-4"
                        aria-label={`${t("data.filters.selectAll")} - ${filter.label}`}
                        onCheckedChange={(checked) => {
                          filter.onSelect(checked ? filterValues : [])
                        }}
                      />
                      {t("data.filters.selectAll")}
                    </label>
                  ) : (
                    <></>
                  )
                }
              >
                <Combobox
                  id={filter.id}
                  variant="multiple"
                  data={filter.data}
                  selectedValues={filter.selectedValues}
                  onSelect={filter.onSelect}
                  disabled={filter.isDisabled}
                  search={filter.search}
                  onOpenChange={filter.onOpenChange}
                />
              </SearchFilterSection>
            )
          })}
        </Accordion>
      </PopoverContent>
    </Popover>
  )
}
