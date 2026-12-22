import type { AssociationSubscription } from "@repo/models/Association"
import { AssociationSubscriptionZodObject } from "@repo/models/Association"
import type { I18nLocale } from "@repo/models/I18n"
import {
  getPriceInputValue,
  getRateInputValue,
  PriceInputZod,
  RateInputZod,
} from "./associationDecimalInputs.ts"

export interface AssociationSubscriptionFormValues extends Pick<AssociationSubscription, "status"> {
  commissionRate: string
  hostingFee: string
}

export const AssociationSubscriptionFormZodObject = AssociationSubscriptionZodObject.extend({
  commissionRate: RateInputZod,
  hostingFee: PriceInputZod,
})

export const getAssociationSubscriptionFormValues = (
  subscription: AssociationSubscription,
  i18nLocale: I18nLocale,
): AssociationSubscriptionFormValues => {
  return {
    status: subscription.status,
    commissionRate: getRateInputValue(subscription.commissionRate, i18nLocale),
    hostingFee: getPriceInputValue(subscription.hostingFee, i18nLocale),
  }
}
