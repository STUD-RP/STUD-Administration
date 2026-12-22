import { associationCreateRouter } from "./association.create/association.create.router.ts"
import { associationGetRouter } from "./association.get/association.get.router.ts"
import { associationGetBankSettingsRouter } from "./association.getBankSettings/association.getBankSettings.router.ts"
import { associationGetAccountingSummaryRouter } from "./association.getAccountingSummary/association.getAccountingSummary.router.ts"
import { associationGetCommissionSummaryRouter } from "./association.getCommissionSummary/association.getCommissionSummary.router.ts"
import { associationSearchCommissionsRouter } from "./association.searchCommissions/association.searchCommissions.router.ts"
import { associationSearchRouter } from "./association.search/association.search.router.ts"
import { associationUpdateRouter } from "./association.update/association.update.router.ts"
import { associationUpdateBankSettingsRouter } from "./association.updateBankSettings/association.updateBankSettings.router.ts"
import { associationUpdateSubscriptionRouter } from "./association.updateSubscription/association.updateSubscription.router.ts"

export const associationRouter = {
  create: associationCreateRouter,
  get: associationGetRouter,
  search: associationSearchRouter,
  update: associationUpdateRouter,
  updateSubscription: associationUpdateSubscriptionRouter,
  getBankSettings: associationGetBankSettingsRouter,
  updateBankSettings: associationUpdateBankSettingsRouter,
  getCommissionSummary: associationGetCommissionSummaryRouter,
  searchCommissions: associationSearchCommissionsRouter,
  getAccountingSummary: associationGetAccountingSummaryRouter,
}
