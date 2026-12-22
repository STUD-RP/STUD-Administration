import { logDataGetFilterValuesContract } from "./logData.getFilterValues/logData.getFilterValues.contract.ts"
import { logDataSearchContract } from "./logData.search/logData.search.contract.ts"

export const logDataContract = {
  search: logDataSearchContract,
  getFilterValues: logDataGetFilterValuesContract,
}
