import { listAssociationsRouter } from "./listAssociations/listAssociations.router.ts"
import { createAssociationRouter } from "./createAssociation/createAssociation.router.ts"
import { getAssociationRouter } from "./getAssociation/getAssociation.router.ts"
import { updateAssociationRouter } from "./updateAssociation/updateAssociation.router.ts"
import { listAdminAccountsRouter } from "./listAdminAccounts/listAdminAccounts.router.ts"
import { createAdminAccountRouter } from "./createAdminAccount/createAdminAccount.router.ts"
import { getBankSettingsRouter } from "./getBankSettings/getBankSettings.router.ts"
import { putBankSettingsRouter } from "./putBankSettings/putBankSettings.router.ts"
import { getBankSettingsForMoneyRouter } from "./getBankSettingsForMoney/getBankSettingsForMoney.router.ts"
import { getCommissionSummaryRouter } from "./getCommissionSummary/getCommissionSummary.router.ts"
import { getAccountingSummaryRouter } from "./getAccountingSummary/getAccountingSummary.router.ts"
import { receiveAdminEventRouter } from "./receiveAdminEvent/receiveAdminEvent.router.ts"

export const v1Router = {
  listAssociations: listAssociationsRouter,
  createAssociation: createAssociationRouter,
  getAssociation: getAssociationRouter,
  updateAssociation: updateAssociationRouter,
  listAdminAccounts: listAdminAccountsRouter,
  createAdminAccount: createAdminAccountRouter,
  getBankSettings: getBankSettingsRouter,
  putBankSettings: putBankSettingsRouter,
  getBankSettingsForMoney: getBankSettingsForMoneyRouter,
  getCommissionSummary: getCommissionSummaryRouter,
  getAccountingSummary: getAccountingSummaryRouter,
  receiveAdminEvent: receiveAdminEventRouter,
}
