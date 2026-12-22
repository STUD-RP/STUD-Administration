import type { Duration } from "@repo/utils/date"
import { calculateSecondsFromDuration } from "@repo/utils/date"
import * as z from "zod"

const process = globalThis.process ?? { env: {} }

export const I18N_LOCALES = ["en-GB", "fr-FR"] as const
export type I18nLocale = (typeof I18N_LOCALES)[number]
export const I18N_LOCALE_DEFAULT = "fr-FR" satisfies I18nLocale
export const I18nLocaleZod = z.enum(I18N_LOCALES)

export const hasI18nLocale = (locale: string): locale is I18nLocale => {
  return I18N_LOCALES.includes(locale)
}

export const I18N_LOCALE_LABELS: {
  [key in I18nLocale]: string
} = {
  "en-GB": "English",
  "fr-FR": "Français",
}

export const I18N_LOCALE_COOKIE_DURATION: Duration = { amount: 1, unit: "year" }
export const I18N_LOCALE_COOKIE_MAX_AGE_SECONDS = calculateSecondsFromDuration({
  duration: I18N_LOCALE_COOKIE_DURATION,
})
export const I18N_LOCALE_COOKIE_NAME = "I18N_LOCALE"

export const TIMEZONES = Intl.supportedValuesOf("timeZone")
export type Timezone = (typeof TIMEZONES)[number]
export const TIMEZONE_DEFAULT = process.env["TZ"] ?? "Europe/Paris"
const TIMEZONES_SET = new Set(TIMEZONES)

/**
 * Bun lists `Asia/Kolkata` while Chromium lists `Asia/Calcutta` and resolves `Asia/Kolkata` to it, so a timezone saved by the API must also pass when it resolves to another name.
 */
const isTimezoneSpelledCanonically = (value: string): boolean => {
  const isOffset = value.startsWith("+") || value.startsWith("-")
  if (isOffset) {
    return false
  }
  try {
    const resolvedTimezone = new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions()
      .timeZone
    const isRecased =
      resolvedTimezone !== value && resolvedTimezone.toLowerCase() === value.toLowerCase()
    return !isRecased
  } catch {
    return false
  }
}

export const hasTimezone = (value: string): boolean => {
  return TIMEZONES_SET.has(value) || isTimezoneSpelledCanonically(value)
}
export const TimezoneZod = z.string().refine(
  (value): value is Timezone => {
    return hasTimezone(value)
  },
  { message: "Invalid timezone" },
)

export type TimezoneListed = Timezone & { readonly __brand: "TimezoneListed" }

const getIsTimezoneListed = (timezone: string): timezone is TimezoneListed => {
  return TIMEZONES_SET.has(timezone)
}

/**
 * Returns the name `TIMEZONES` lists for the zone of `timezone` (`America/Indiana/Indianapolis` for `America/Indianapolis`), or `null` when it lists none.
 *
 * Only server code calls it. The listed names are those of the runtime it runs in, and a browser does not list the same names as the API.
 *
 * @see docs/adr/0001-user-timezones-are-stored-under-their-listed-name.md
 */
export const getTimezoneListed = (timezone: string): TimezoneListed | null => {
  if (getIsTimezoneListed(timezone)) {
    return timezone
  }
  const instant = Temporal.Instant.fromEpochMilliseconds(0)
  try {
    const zonedDateTime = instant.toZonedDateTimeISO(timezone)
    const timezoneListed = TIMEZONES.find(
      (timezoneCandidate): timezoneCandidate is TimezoneListed => {
        return zonedDateTime.equals(instant.toZonedDateTimeISO(timezoneCandidate))
      },
    )
    return timezoneListed ?? null
  } catch {
    return null
  }
}

/**
 * Parses a timezone into the name `TIMEZONES` lists for its zone, the only name `User.timezone` accepts.
 *
 * Only server code parses it, so it never appears in an output schema, which the browser validates.
 *
 * @see docs/adr/0001-user-timezones-are-stored-under-their-listed-name.md
 */
export const TimezoneListedZod = TimezoneZod.transform((timezone, context): TimezoneListed => {
  const timezoneListed = getTimezoneListed(timezone)
  if (timezoneListed == null) {
    context.addIssue({ code: "custom", message: "Must be a timezone with a listed name." })
    return z.NEVER
  }
  return timezoneListed
})

export const getTimezoneLabel = (timezone: string): string => {
  return timezone.replaceAll("_", " ")
}

export const TIMEZONE_COOKIE_DURATION: Duration = { amount: 1, unit: "year" }
export const TIMEZONE_COOKIE_MAX_AGE_SECONDS = calculateSecondsFromDuration({
  duration: TIMEZONE_COOKIE_DURATION,
})
export const TIMEZONE_COOKIE_NAME = "TIMEZONE"
export const TIMEZONE_AUTO_DETECTED_COOKIE_NAME = "TIMEZONE_AUTO_DETECTED"

/**
 * Every persisted amount is stored in integer minor units (cents) next to its currency.
 */
export const CURRENCIES = ["EUR"] as const
export type Currency = (typeof CURRENCIES)[number]
export const CurrencyZod = z.enum(CURRENCIES)
export const CURRENCY_DEFAULT = "EUR" satisfies Currency

/**
 * Number of decimal places in a currency's minor unit, per ISO 4217.
 *
 * `satisfies Record<Currency, number>`: adding a currency without its exponent is a compile error rather than a silent 100x mispricing (`JPY` is zero-decimal, `KWD` three-decimal).
 */
export const CURRENCY_MINOR_UNIT_EXPONENT = {
  EUR: 2,
} satisfies Record<Currency, number>

export const priceConverter = {
  centsToMajorUnit: (cents: number, currency: Currency): number => {
    return cents / 10 ** CURRENCY_MINOR_UNIT_EXPONENT[currency]
  },
  majorUnitToCents: (majorUnit: number, currency: Currency): number => {
    return Math.round(majorUnit * 10 ** CURRENCY_MINOR_UNIT_EXPONENT[currency])
  },
}

export const PriceZod = {
  cents: z.coerce.number<number>().int(),
  currency: CurrencyZod,
}
export const PriceZodObject = z.object(PriceZod)
export type Price = z.infer<typeof PriceZodObject>

/**
 * @see https://www.iso.org/iso-3166-country-codes.html
 */
export const COUNTRIES_ISO = [
  "AD",
  "AE",
  "AF",
  "AG",
  "AI",
  "AL",
  "AM",
  "AO",
  "AQ",
  "AR",
  "AS",
  "AT",
  "AU",
  "AW",
  "AX",
  "AZ",
  "BA",
  "BB",
  "BD",
  "BE",
  "BF",
  "BG",
  "BH",
  "BI",
  "BJ",
  "BL",
  "BM",
  "BN",
  "BO",
  "BQ",
  "BR",
  "BS",
  "BT",
  "BV",
  "BW",
  "BY",
  "BZ",
  "CA",
  "CC",
  "CD",
  "CF",
  "CG",
  "CH",
  "CI",
  "CK",
  "CL",
  "CM",
  "CN",
  "CO",
  "CR",
  "CU",
  "CV",
  "CW",
  "CX",
  "CY",
  "CZ",
  "DE",
  "DJ",
  "DK",
  "DM",
  "DO",
  "DZ",
  "EC",
  "EE",
  "EG",
  "EH",
  "ER",
  "ES",
  "ET",
  "FI",
  "FJ",
  "FK",
  "FM",
  "FO",
  "FR",
  "GA",
  "GB",
  "GD",
  "GE",
  "GF",
  "GG",
  "GH",
  "GI",
  "GL",
  "GM",
  "GN",
  "GP",
  "GQ",
  "GR",
  "GS",
  "GT",
  "GU",
  "GW",
  "GY",
  "HK",
  "HM",
  "HN",
  "HR",
  "HT",
  "HU",
  "ID",
  "IE",
  "IL",
  "IM",
  "IN",
  "IO",
  "IQ",
  "IR",
  "IS",
  "IT",
  "JE",
  "JM",
  "JO",
  "JP",
  "KE",
  "KG",
  "KH",
  "KI",
  "KM",
  "KN",
  "KP",
  "KR",
  "KW",
  "KY",
  "KZ",
  "LA",
  "LB",
  "LC",
  "LI",
  "LK",
  "LR",
  "LS",
  "LT",
  "LU",
  "LV",
  "LY",
  "MA",
  "MC",
  "MD",
  "ME",
  "MF",
  "MG",
  "MH",
  "MK",
  "ML",
  "MM",
  "MN",
  "MO",
  "MP",
  "MQ",
  "MR",
  "MS",
  "MT",
  "MU",
  "MV",
  "MW",
  "MX",
  "MY",
  "MZ",
  "NA",
  "NC",
  "NE",
  "NF",
  "NG",
  "NI",
  "NL",
  "NO",
  "NP",
  "NR",
  "NU",
  "NZ",
  "OM",
  "PA",
  "PE",
  "PF",
  "PG",
  "PH",
  "PK",
  "PL",
  "PM",
  "PN",
  "PR",
  "PS",
  "PT",
  "PW",
  "PY",
  "QA",
  "RE",
  "RO",
  "RS",
  "RU",
  "RW",
  "SA",
  "SB",
  "SC",
  "SD",
  "SE",
  "SG",
  "SH",
  "SI",
  "SJ",
  "SK",
  "SL",
  "SM",
  "SN",
  "SO",
  "SR",
  "SS",
  "ST",
  "SV",
  "SX",
  "SY",
  "SZ",
  "TC",
  "TD",
  "TF",
  "TG",
  "TH",
  "TJ",
  "TK",
  "TL",
  "TM",
  "TN",
  "TO",
  "TR",
  "TT",
  "TV",
  "TW",
  "TZ",
  "UA",
  "UG",
  "UM",
  "US",
  "UY",
  "UZ",
  "VA",
  "VC",
  "VE",
  "VG",
  "VI",
  "VN",
  "VU",
  "WF",
  "WS",
  "YE",
  "YT",
  "ZA",
  "ZM",
  "ZW",
] as const
export type CountryISO = (typeof COUNTRIES_ISO)[number]
export const CountryISOZod = z.enum(COUNTRIES_ISO)
