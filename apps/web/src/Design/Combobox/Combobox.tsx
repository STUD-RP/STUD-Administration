import { noop } from "@repo/utils/function"
import { defaultFilter } from "cmdk"
import { Check, ChevronsUpDown } from "lucide-react"
import {
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { useBoolean } from "../../Hook/useBoolean.ts"
import { useInfiniteScroll } from "../../Hook/useInfiniteScroll.ts"
import { Button } from "../Button/Button.tsx"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../Command/Command.tsx"
import type { DataEmptyProps } from "../DataEmpty/DataEmpty.tsx"
import { DataEmpty } from "../DataEmpty/DataEmpty.tsx"
import { DataError } from "../DataError/DataError.tsx"
import { Popover, PopoverContent, PopoverTrigger } from "../Popover/Popover.tsx"
import { Spinner } from "../Spinner/Spinner.tsx"

const GROUP_DEFAULT = "GROUP_DEFAULT"
const KEYWORDS_DEFAULT: string[] = []
const SELECTED_VALUES_DEFAULT: string[] = []

const SCORE_RELEVANCE_MINIMUM = 0.05
const ON_LOAD_MORE_DEFAULT = noop

export interface ComboboxDataItem {
  value: string
  display?: React.ReactNode
  label: string
  description?: string
  keywords?: string[]
  disabled?: boolean
  group?: {
    id: string
    label?: React.ReactNode
  }
}

interface SingleSelectProps<T extends readonly ComboboxDataItem[]> {
  variant?: "single"
  selectedValue?: T[number]["value"] | null
  onSelect: (value: T[number]["value"] | null) => void
}

interface MultiSelectProps<T extends readonly ComboboxDataItem[]> {
  variant: "multiple"
  selectedValues?: Array<T[number]["value"]>
  onSelect: (values: Array<T[number]["value"]>) => void
}

/**
 * The parent searches and paginates `data` itself, so the list shows `data` as given instead of filtering it.
 */
export interface ComboboxSearch {
  value: string
  onChange: (value: string) => void
  isLoading: boolean
  isError: boolean
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
}

export interface ComboboxHandle {
  focus: () => void
  open: () => void
}

interface SharedProps<T extends readonly ComboboxDataItem[]> {
  ref?: React.Ref<ComboboxHandle>
  id?: string
  data: T
  className?: string
  disabled?: boolean
  "aria-invalid"?: boolean

  dataEmptyProps?: DataEmptyProps

  /** How selected values render in the closed trigger: comma-separated text (default) or separated chips. */
  selectedItemsVariant?: "text" | "chips"

  /** Set when rendered inside a modal dialog, otherwise the scroll lock of the modal blocks wheel scrolling in the list. */
  isModal?: boolean

  onCloseAutoFocus?: (event: Event) => void

  search?: ComboboxSearch
  onOpenChange?: (isOpen: boolean) => void
}

export type ComboboxSingleProps<T extends readonly ComboboxDataItem[]> = SingleSelectProps<T> &
  SharedProps<T>

export type ComboboxMultiProps<T extends readonly ComboboxDataItem[]> = MultiSelectProps<T> &
  SharedProps<T>

export type ComboboxProps<T extends readonly ComboboxDataItem[]> =
  | ComboboxSingleProps<T>
  | ComboboxMultiProps<T>

const isMultipleVariant = <T extends readonly ComboboxDataItem[]>(
  props: ComboboxProps<T>,
): props is ComboboxMultiProps<T> => {
  return props.variant === "multiple"
}

export const Combobox = <T extends readonly ComboboxDataItem[]>(
  props: ComboboxProps<T>,
): React.ReactNode => {
  const {
    ref,
    id,
    data: dataRaw,
    className,
    disabled = false,
    "aria-invalid": isInvalid,
    dataEmptyProps,
    selectedItemsVariant = "text",
    isModal = false,
    onCloseAutoFocus,
    search,
    onOpenChange,
  } = props

  const t = useTranslations()
  const [listElement, setListElement] = useState<HTMLDivElement | null>(null)
  const isMultiple = isMultipleVariant(props)

  const internalSelectedValues: string[] = useMemo(() => {
    if (isMultiple) {
      return props.selectedValues ?? SELECTED_VALUES_DEFAULT
    }
    return props.selectedValue == null ? SELECTED_VALUES_DEFAULT : [props.selectedValue]
  }, [isMultiple, props])

  const [internalSearchValue, setInternalSearchValue] = useState("")
  const searchValue = search?.value ?? internalSearchValue
  const setSearchValue = search?.onChange ?? setInternalSearchValue
  const isSearchResult = search != null && searchValue.length > 0

  /**
   * Selected items come first, and the other items keep their original order. The results of a search the parent runs keep the order of their relevance.
   */
  const data = useMemo(() => {
    if (isSearchResult) {
      return dataRaw
    }
    return dataRaw.toSorted((item1, item2) => {
      const isSelected1 = internalSelectedValues.includes(item1.value)
      const isSelected2 = internalSelectedValues.includes(item2.value)
      return Number(isSelected2) - Number(isSelected1)
    })
  }, [dataRaw, internalSelectedValues, isSearchResult])

  const { value: isOpen, setValue: setIsOpenValue } = useBoolean()

  const setIsOpen = (nextIsOpen: boolean): void => {
    setIsOpenValue(nextIsOpen)
    onOpenChange?.(nextIsOpen)
    if (!nextIsOpen) {
      setSearchValue("")
    }
  }

  const { sentinelRef } = useInfiniteScroll({
    hasMore: search?.hasMore ?? false,
    isLoading: search?.isLoadingMore ?? false,
    onLoadMore: search?.onLoadMore ?? ON_LOAD_MORE_DEFAULT,
    root: listElement,
  })

  const onInternalSelect = (newValues: string[]): void => {
    if (isMultiple) {
      props.onSelect(newValues)
      return
    }
    props.onSelect(newValues[0] ?? null)
    setIsOpen(false)
  }

  const selectedItems = useMemo(() => {
    return internalSelectedValues
      .map((value) => {
        return data.find((item) => {
          return item.value === value
        })
      })
      .filter((item) => {
        return item != null
      })
  }, [data, internalSelectedValues])

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  useImperativeHandle(ref, () => {
    return {
      focus: () => {
        triggerRef.current?.focus({ focusVisible: true })
      },
      open: () => {
        setIsOpen(true)
      },
    }
  })

  const [popoverWidth, setPopoverWidth] = useState<string | number>("auto")

  useEffect(() => {
    const element = triggerRef.current
    if (element == null) {
      return noop
    }
    setPopoverWidth(element.offsetWidth)
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry != null) {
        setPopoverWidth(entry.contentRect.width)
      }
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [])

  const groupedData = useMemo(() => {
    const groups: Record<string, { label: React.ReactNode; items: ComboboxDataItem[] }> = {}
    for (const item of data) {
      const groupId = item.group?.id ?? GROUP_DEFAULT
      const group = groups[groupId] ?? { label: item.group?.label, items: [] }
      group.items.push(item)
      groups[groupId] = group
    }
    return groups
  }, [data])

  const labelByValue = useMemo(() => {
    return new Map(
      data.map((item) => {
        return [item.value, item.label]
      }),
    )
  }, [data])

  const filter = useCallback(
    (value: string, searchQuery: string, keywords?: string[]): number => {
      const score = defaultFilter?.(labelByValue.get(value) ?? value, searchQuery, keywords) ?? 0
      return score < SCORE_RELEVANCE_MINIMUM ? 0 : score
    },
    [labelByValue],
  )

  const handleSelect = (value: string): void => {
    const isSelected = internalSelectedValues.includes(value)
    if (!isMultiple) {
      onInternalSelect(isSelected ? [] : [value])
      return
    }
    onInternalSelect(
      isSelected
        ? internalSelectedValues.filter((selectedValue) => {
            return selectedValue !== value
          })
        : [...internalSelectedValues, value],
    )
  }

  const groups = Object.entries(groupedData)
  const hasItemDescriptions = dataRaw.some((item) => {
    return item.description != null
  })

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen} modal={isModal}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          ref={triggerRef}
          variant="ghost"
          disabled={disabled}
          aria-label={
            selectedItems.length > 0
              ? selectedItems
                  .map((item) => {
                    return item.label
                  })
                  .join(", ")
              : t("data.selectEmpty")
          }
          role="combobox"
          aria-controls={listElement?.id}
          aria-expanded={isOpen}
          aria-invalid={isInvalid}
          className={classNames(
            "h-auto w-full justify-start rounded-md border border-gray bg-white px-1 py-2.5 text-left font-normal break-all text-content-primary shadow-xs outline-none hover:bg-white focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:outline-0",
            "aria-invalid:border-state-error aria-invalid:ring-[3px] aria-invalid:ring-state-error/20",
            {
              "border-primary ring-[3px] ring-primary/50": isOpen,
            },
            className,
          )}
        >
          <ChevronsUpDown size={20} className="shrink-0" />
          <ComboboxSelectedItems items={selectedItems} variant={selectedItemsVariant} />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        style={{ width: popoverWidth }}
        className="p-0"
        aria-label={t("data.search.placeholder")}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          searchInputRef.current?.focus()
        }}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <Command filter={filter} shouldFilter={search == null}>
          <CommandInput
            ref={searchInputRef}
            placeholder={t("data.search.placeholder")}
            value={searchValue}
            onValueChange={setSearchValue}
          />
          {(search?.isError ?? false) ? (
            <div className="py-6">
              <DataError small />
            </div>
          ) : (
            <></>
          )}
          <CommandList
            ref={setListElement}
            className={classNames({ "max-h-112": hasItemDescriptions })}
          >
            <ComboboxListStatus search={search} dataEmptyProps={dataEmptyProps} />
            {groups.map(([groupId, group], groupIndex) => {
              return (
                <Fragment key={groupId}>
                  {groupIndex > 0 ? <CommandSeparator className="mx-1" /> : <></>}
                  <CommandGroup heading={groupId === GROUP_DEFAULT ? undefined : group.label}>
                    {group.items.map((item) => {
                      const isSelected = internalSelectedValues.includes(item.value)
                      return (
                        <CommandItem
                          key={item.value}
                          value={item.value}
                          keywords={[item.label, ...(item.keywords ?? KEYWORDS_DEFAULT)]}
                          disabled={item.disabled}
                          onSelect={() => {
                            handleSelect(item.value)
                          }}
                        >
                          <Check
                            className={classNames({
                              "opacity-100": isSelected,
                              "opacity-0": !isSelected,
                            })}
                          />
                          {item.description == null ? (
                            (item.display ?? item.label)
                          ) : (
                            <div className="flex flex-col gap-0.5">
                              {item.display ?? item.label}
                              <span className="text-xs text-content-secondary">
                                {item.description}
                              </span>
                            </div>
                          )}
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                </Fragment>
              )
            })}
            {search != null && search.hasMore && !search.isLoading ? (
              <div ref={sentinelRef} className="flex justify-center py-2">
                {search.isLoadingMore ? <Spinner size={20} /> : <></>}
              </div>
            ) : (
              <></>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

interface ComboboxListStatusProps {
  search: ComboboxSearch | undefined
  dataEmptyProps: DataEmptyProps | undefined
}
const ComboboxListStatus: React.FC<ComboboxListStatusProps> = (props) => {
  const { search, dataEmptyProps } = props

  if (search?.isLoading ?? false) {
    return (
      <div className="flex justify-center py-6">
        <Spinner size={24} />
      </div>
    )
  }
  if (search?.isError ?? false) {
    return <></>
  }
  return (
    <CommandEmpty>
      <DataEmpty small {...dataEmptyProps} />
    </CommandEmpty>
  )
}

interface ComboboxSelectedItemsProps {
  items: ComboboxDataItem[]
  variant: "text" | "chips"
}
const ComboboxSelectedItems: React.FC<ComboboxSelectedItemsProps> = (props) => {
  const { items, variant } = props
  const t = useTranslations()

  if (items.length <= 0) {
    return <span className="truncate">{t("data.selectEmpty")}</span>
  }

  if (variant === "chips") {
    return (
      <span className="flex flex-1 flex-wrap items-center gap-1">
        {items.map((item) => {
          return (
            <span
              key={item.value}
              className="inline-flex items-center gap-1 rounded-md bg-background-tint px-2 py-0.5 text-xs font-semibold text-primary shadow-xs"
            >
              {item.display ?? item.label}
            </span>
          )
        })}
      </span>
    )
  }

  return (
    <span className="flex flex-wrap items-center gap-y-1 truncate">
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        return (
          <span key={item.value} className="inline-flex items-center truncate">
            {item.display ?? item.label}
            {isLast ? <></> : <span className="mr-1">,</span>}
          </span>
        )
      })}
    </span>
  )
}
