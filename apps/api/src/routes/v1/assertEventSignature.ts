import { ORPCError } from "@orpc/server"
import { getIsSecretEqual } from "@repo/utils/crypto"
import crypto from "node:crypto"
import { ADMIN_WEBHOOK_SECRET } from "../../configuration.ts"

export const INVALID_SIGNATURE_CODE = "INVALID_SIGNATURE"

/**
 * Throws when the event does not come from the gateway. The signature covers the bytes of the body, so it is verified before they are decoded.
 */
export const assertEventSignature = async (request: Request): Promise<void> => {
  const body = await request.clone().bytes()
  const signature = crypto.createHmac("sha256", ADMIN_WEBHOOK_SECRET).update(body).digest("hex")
  const signatureReceived = request.headers.get("x-studrp-signature") ?? ""
  if (!getIsSecretEqual(signatureReceived, `sha256=${signature}`)) {
    throw new ORPCError(INVALID_SIGNATURE_CODE, {
      status: 401,
      message: '"X-StudRP-Signature" does not match the body.',
    })
  }
}
