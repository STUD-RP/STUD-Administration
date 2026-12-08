type SearchParamValue = string | number | boolean | null

type SearchParamsObject = Record<string, SearchParamValue | SearchParamValue[] | undefined>

const getSearchParamText = (value: SearchParamValue): string => {
  if (value === null) {
    return ""
  }
  return String(value)
}

/**
 * Write a search object as a standard query string: a list repeats its key once per value, `null` becomes an empty value and `undefined` is left out.
 * @param search
 * @example stringifySearchParams({ status: ["ACCEPTED", "DELIVERED"], page: 2 }) // "?status=ACCEPTED&status=DELIVERED&page=2"
 */
export const stringifySearchParams = (search: SearchParamsObject): string => {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined) {
      continue
    }
    const values = Array.isArray(value) ? value : [value]
    for (const item of values) {
      searchParams.append(key, getSearchParamText(item))
    }
  }
  const searchString = searchParams.toString()
  return searchString.length > 0 ? `?${searchString}` : ""
}

/**
 * Read a query string without guessing types: every value stays a string, and a repeated key becomes a list. Converting the values is the job of the schema that validates them.
 * @param searchString
 * @example parseSearchParams("?status=ACCEPTED&status=DELIVERED&page=2") // { status: ["ACCEPTED", "DELIVERED"], page: "2" }
 */
export const parseSearchParams = (searchString: string): Record<string, string | string[]> => {
  const search = new Map<string, string | string[]>()
  for (const [key, value] of new URLSearchParams(searchString)) {
    const previousValue = search.get(key)
    if (previousValue == null) {
      search.set(key, value)
    } else if (Array.isArray(previousValue)) {
      previousValue.push(value)
    } else {
      search.set(key, [previousValue, value])
    }
  }
  return Object.fromEntries(search)
}
