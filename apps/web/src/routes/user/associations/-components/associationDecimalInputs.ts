import type { AssociationPrice, AssociationRate } from "@repo/models/Association"
import { AssociationPriceZodObject, AssociationRateZod } from "@repo/models/Association"
import type { I18nLocale } from "@repo/models/I18n"
import { CURRENCY_DEFAULT, CURRENCY_MINOR_UNIT_EXPONENT, priceConverter } from "@repo/models/I18n"
import { parseNumberInput, percentToRatio, ratioToPercent } from "@repo/utils/math"
import * as z from "zod"

const PERCENT_FRACTION_DIGITS_MAX = 20
const PRICE_FRACTION_DIGITS = CURRENCY_MINOR_UNIT_EXPONENT[CURRENCY_DEFAULT]
const PRICE_INPUT_REGEX = new RegExp(`^\\d+(?:[.,]\\d{1,${PRICE_FRACTION_DIGITS}})?$`, "u")

export const getRateInputValue = (rate: AssociationRate, i18nLocale: I18nLocale): string => {
  return ratioToPercent(rate).toLocaleString(i18nLocale, {
    maximumFractionDigits: PERCENT_FRACTION_DIGITS_MAX,
  })
}

export const getPriceInputValue = (price: AssociationPrice, i18nLocale: I18nLocale): string => {
  return priceConverter.centsToMajorUnit(price.cents, price.currency).toLocaleString(i18nLocale, {
    minimumFractionDigits: PRICE_FRACTION_DIGITS,
    useGrouping: false,
  })
}

/** An input that reads as no value stays as typed, so its error tells an empty input from an invalid one. */
export const RateInputZod = z.preprocess((input: string) => {
  const percent = parseNumberInput(input)
  return percent == null ? input : percentToRatio(percent)
}, AssociationRateZod)

export const PriceInputZod = z.preprocess((input: string) => {
  const amount = PRICE_INPUT_REGEX.test(input.trim()) ? parseNumberInput(input) : null
  return amount == null
    ? input
    : {
        cents: priceConverter.majorUnitToCents(amount, CURRENCY_DEFAULT),
        currency: CURRENCY_DEFAULT,
      }
}, AssociationPriceZodObject)
