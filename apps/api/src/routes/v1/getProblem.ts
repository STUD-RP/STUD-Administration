import { ValidationError } from "@orpc/contract"
import { ORPCError } from "@orpc/server"
import type { AssociationUniqueField } from "@repo/models/Association"
import { AssociationConflictErrorDataZodObject } from "@repo/models/Association"
import type { AssociationV1 } from "@repo/models/AssociationV1"
import type { Entity } from "@repo/models/Entity"
import * as z from "zod"
import { INVALID_SIGNATURE_CODE } from "./assertEventSignature.ts"

export interface ProblemFieldError {
  field: string
  message: string
}

/**
 * How every service answers an error.
 *
 * @see https://www.rfc-editor.org/rfc/rfc9457
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/common/schemas.yaml
 */
export interface Problem {
  type: string
  title: string
  status: number
  detail: string

  /** The path of the request. */
  instance: string
  requestId: Entity["id"]
  errors?: ProblemFieldError[]
}

type ProblemKind = Pick<Problem, "type" | "title" | "status">
type ProblemDescription = ProblemKind & Pick<Problem, "detail" | "errors">

const PROBLEM_TYPE_URL = "https://docs.studrp.example/errors"
const PROBLEM_KINDS = {
  badRequest: {
    type: `${PROBLEM_TYPE_URL}/bad-request`,
    title: "Requête invalide",
    status: 400,
  },
  unauthorized: {
    type: `${PROBLEM_TYPE_URL}/unauthorized`,
    title: "Authentification requise",
    status: 401,
  },
  invalidSignature: {
    type: `${PROBLEM_TYPE_URL}/invalid-signature`,
    title: "Signature invalide",
    status: 401,
  },
  forbidden: { type: `${PROBLEM_TYPE_URL}/forbidden`, title: "Accès refusé", status: 403 },
  notFound: { type: `${PROBLEM_TYPE_URL}/not-found`, title: "Ressource introuvable", status: 404 },
  conflict: { type: `${PROBLEM_TYPE_URL}/conflict`, title: "Conflit", status: 409 },
  validation: { type: `${PROBLEM_TYPE_URL}/validation`, title: "Données invalides", status: 422 },
  internal: { type: `${PROBLEM_TYPE_URL}/internal`, title: "Erreur interne", status: 500 },
} as const satisfies Record<string, ProblemKind>

/**
 * A body that breaks a rule is well formed, while a parameter that is not of its type makes the whole request malformed.
 */
const getValidationProblem = (issues: ValidationError["issues"]): ProblemDescription => {
  const errors = issues.map((issue): ProblemFieldError => {
    const [location = "", ...fieldPath] = issue.path ?? []
    return {
      field: z.core.toDotPath(fieldPath.length > 0 ? fieldPath : [location]),
      message: issue.message,
    }
  })
  const isBodyInvalid = issues.every((issue) => {
    return issue.path?.[0] === "body"
  })
  return isBodyInvalid
    ? { ...PROBLEM_KINDS.validation, detail: "One or more fields are invalid.", errors }
    : { ...PROBLEM_KINDS.badRequest, detail: "One or more parameters are invalid.", errors }
}

const FIELD_V1_BY_UNIQUE_FIELD = {
  name: "displayName",
  slug: "slug",
  siret: "siret",
} as const satisfies Record<AssociationUniqueField, keyof AssociationV1 | "siret">

const getConflictErrors = (data: unknown): ProblemFieldError[] | undefined => {
  return AssociationConflictErrorDataZodObject.safeParse(data).data?.fields.map((field) => {
    return {
      field: FIELD_V1_BY_UNIQUE_FIELD[field],
      message: "Another association already uses this value.",
    }
  })
}

/**
 * Describes an unexpected error without any of its details, as they may hold a secret.
 */
export const getProblemDescription = (error: unknown): ProblemDescription => {
  if (error instanceof ORPCError) {
    if (error.code === "BAD_REQUEST" && error.cause instanceof ValidationError) {
      return getValidationProblem(error.cause.issues)
    }
    const detail = error.message
    switch (error.code) {
      case "BAD_REQUEST": {
        return { ...PROBLEM_KINDS.badRequest, detail }
      }
      case "UNAUTHORIZED": {
        return { ...PROBLEM_KINDS.unauthorized, detail }
      }
      case INVALID_SIGNATURE_CODE: {
        return { ...PROBLEM_KINDS.invalidSignature, detail }
      }
      case "FORBIDDEN": {
        return { ...PROBLEM_KINDS.forbidden, detail }
      }
      case "NOT_FOUND": {
        return { ...PROBLEM_KINDS.notFound, detail }
      }
      case "CONFLICT": {
        return { ...PROBLEM_KINDS.conflict, detail, errors: getConflictErrors(error.data) }
      }
    }
  }
  return { ...PROBLEM_KINDS.internal, detail: "An unexpected error occurred." }
}
