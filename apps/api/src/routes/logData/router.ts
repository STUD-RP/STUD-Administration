import { logDataGetFilterValuesRouter } from "./logData.getFilterValues/logData.getFilterValues.router.ts"
import { logDataSearchRouter } from "./logData.search/logData.search.router.ts"

export const logDataRouter = {
  search: logDataSearchRouter,
  getFilterValues: logDataGetFilterValuesRouter,
}
