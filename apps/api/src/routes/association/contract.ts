import { associationCreateContract } from "./association.create/association.create.contract.ts"
import { associationGetContract } from "./association.get/association.get.contract.ts"
import { associationGetBankSettingsContract } from "./association.getBankSettings/association.getBankSettings.contract.ts"
import { associationGetAccountingSummaryContract } from "./association.getAccountingSummary/association.getAccountingSummary.contract.ts"
import { associationGetCommissionSummaryContract } from "./association.getCommissionSummary/association.getCommissionSummary.contract.ts"
import { associationSearchCommissionsContract } from "./association.searchCommissions/association.searchCommissions.contract.ts"
import { associationSearchContract } from "./association.search/association.search.contract.ts"
import { associationUpdateContract } from "./association.update/association.update.contract.ts"
import { associationUpdateBankSettingsContract } from "./association.updateBankSettings/association.updateBankSettings.contract.ts"
import { associationUpdateSubscriptionContract } from "./association.updateSubscription/association.updateSubscription.contract.ts"

export const associationContract = {
  create: associationCreateContract,
  get: associationGetContract,
  search: associationSearchContract,
  update: associationUpdateContract,
  updateSubscription: associationUpdateSubscriptionContract,
  getBankSettings: associationGetBankSettingsContract,
  updateBankSettings: associationUpdateBankSettingsContract,
  getCommissionSummary: associationGetCommissionSummaryContract,
  searchCommissions: associationSearchCommissionsContract,
  getAccountingSummary: associationGetAccountingSummaryContract,
}
