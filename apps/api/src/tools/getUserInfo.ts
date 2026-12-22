import type { UserLastConnection } from "@repo/models/AuthUser"
import { UAParser } from "ua-parser-js"
import type { ORPCContext } from "../oRPC.ts"

interface GetUserInfoInput {
  context: ORPCContext
}

export const getUserInfo = async (
  input: GetUserInfoInput,
): Promise<Omit<UserLastConnection, "at">> => {
  const { os, browser } = await UAParser(input.context.reqHeaders).withClientHints()
  return { operatingSystemName: os.name ?? null, browserName: browser.name ?? null }
}
