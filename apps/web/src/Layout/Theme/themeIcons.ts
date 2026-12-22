import type { Theme } from "@repo/models/AuthUser"
import type { LucideIcon } from "lucide-react"
import { Monitor, Moon, Sun } from "lucide-react"

export const THEME_ICONS = {
  system: Monitor,
  light: Sun,
  dark: Moon,
} as const satisfies Record<Theme, LucideIcon>
