import { listAssociationsContract } from "./listAssociations/listAssociations.contract.ts"
import { createAssociationContract } from "./createAssociation/createAssociation.contract.ts"
import { getAssociationContract } from "./getAssociation/getAssociation.contract.ts"
import { updateAssociationContract } from "./updateAssociation/updateAssociation.contract.ts"
import { listAdminAccountsContract } from "./listAdminAccounts/listAdminAccounts.contract.ts"
import { createAdminAccountContract } from "./createAdminAccount/createAdminAccount.contract.ts"
import { getBankSettingsContract } from "./getBankSettings/getBankSettings.contract.ts"
import { putBankSettingsContract } from "./putBankSettings/putBankSettings.contract.ts"
import { getBankSettingsForMoneyContract } from "./getBankSettingsForMoney/getBankSettingsForMoney.contract.ts"
import { getCommissionSummaryContract } from "./getCommissionSummary/getCommissionSummary.contract.ts"
import { getAccountingSummaryContract } from "./getAccountingSummary/getAccountingSummary.contract.ts"
import { listTicketsContract } from "./listTickets/listTickets.contract.ts"
import { createTicketContract } from "./createTicket/createTicket.contract.ts"
import { getTicketContract } from "./getTicket/getTicket.contract.ts"
import { updateTicketContract } from "./updateTicket/updateTicket.contract.ts"
import { addTicketMessageContract } from "./addTicketMessage/addTicketMessage.contract.ts"
import { receiveAdminEventContract } from "./receiveAdminEvent/receiveAdminEvent.contract.ts"

/**
 * Named after the operations of the contract between the services.
 *
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml
 */
export const v1Contract = {
  listAssociations: listAssociationsContract,
  createAssociation: createAssociationContract,
  getAssociation: getAssociationContract,
  updateAssociation: updateAssociationContract,
  listAdminAccounts: listAdminAccountsContract,
  createAdminAccount: createAdminAccountContract,
  getBankSettings: getBankSettingsContract,
  putBankSettings: putBankSettingsContract,
  getBankSettingsForMoney: getBankSettingsForMoneyContract,
  getCommissionSummary: getCommissionSummaryContract,
  getAccountingSummary: getAccountingSummaryContract,
  listTickets: listTicketsContract,
  createTicket: createTicketContract,
  getTicket: getTicketContract,
  updateTicket: updateTicketContract,
  addTicketMessage: addTicketMessageContract,
  receiveAdminEvent: receiveAdminEventContract,
}
