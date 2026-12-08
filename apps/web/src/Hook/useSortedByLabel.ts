import { useLocale } from "use-intl"
import { useMemo } from "react"

export interface UseSortedByLabelInput<Value extends string> {
  values: readonly Value[]
  getLabel: (value: Value) => string
  valueLast?: Value
}

export const useSortedByLabel = <Value extends string>(
  input: UseSortedByLabelInput<Value>,
): Value[] => {
  const { values, getLabel, valueLast } = input

  const i18nLocale = useLocale()
  const collator = useMemo(() => {
    return new Intl.Collator(i18nLocale)
  }, [i18nLocale])

  const valuesLabelled = values.map((value) => {
    return { value, label: getLabel(value) }
  })
  valuesLabelled.sort((first, second) => {
    if (first.value === valueLast || second.value === valueLast) {
      return Number(first.value === valueLast) - Number(second.value === valueLast)
    }
    return collator.compare(first.label, second.label)
  })
  return valuesLabelled.map((valueLabelled) => {
    return valueLabelled.value
  })
}
