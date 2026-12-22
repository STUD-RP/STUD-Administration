import type { UserCreate } from "@repo/models/AuthUser"

export const USER_FIELD_LABEL_KEYS = {
  displayName: "User.displayName.label",
  email: "User.email.label",
  role: "User.role.label",
  associationIds: "User.associations.label",
} as const satisfies Record<keyof UserCreate, string>
