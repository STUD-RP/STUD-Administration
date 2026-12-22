import { classNames } from "../../configuration.ts"
import { TooltipHelper } from "../Tooltip/Tooltip.tsx"
import { AndroidIcon } from "./AndroidIcon.tsx"
import { IOSIcon } from "./IOSIcon.tsx"
import { LinuxIcon } from "./LinuxIcon.tsx"
import { MacOSIcon } from "./MacOSIcon.tsx"
import { MicrosoftIcon } from "./MicrosoftIcon.tsx"

type OperatingSystemNameKnown = "Android" | "iOS" | "Linux" | "macOS" | "Microsoft"

export interface OperatingSystemDisplayProps {
  os?: string
  size?: number
  withLabel?: boolean
  className?: string
}

export const OperatingSystemDisplay: React.FC<OperatingSystemDisplayProps> = (
  props,
): React.ReactNode => {
  const { os = "", size = 32, withLabel = true, className } = props

  const operatingSystem = os.toLowerCase()

  /**
   * @see https://docs.uaparser.dev/info/os/name.html
   */
  const operatingSystemsKnown: Record<
    OperatingSystemNameKnown,
    {
      matchers: string[]
      icon: React.ReactNode
    }
  > = {
    Android: {
      matchers: ["android"],
      icon: <AndroidIcon width={size} height={size} />,
    },
    iOS: {
      matchers: ["ios"],
      icon: <IOSIcon width={size} height={size} />,
    },
    Linux: {
      matchers: [
        "debian",
        "ubuntu",
        "fedora",
        "red hat",
        "suse",
        "gentoo",
        "mint",
        "raspbian",
        "manjaro",
        "gnu",
        "arch",
      ],
      icon: <LinuxIcon width={size} height={size} />,
    },
    macOS: {
      matchers: ["macos"],
      icon: <MacOSIcon width={size} height={size} />,
    },
    Microsoft: {
      matchers: ["windows", "windows phone", "windows mobile"],
      icon: <MicrosoftIcon width={size} height={size} />,
    },
  }

  const icon = Object.entries(operatingSystemsKnown).find(([key, value]) => {
    return value.matchers.includes(operatingSystem) || operatingSystem === key.toLowerCase()
  })?.[1].icon

  if (withLabel) {
    return (
      <span className={classNames("flex items-center gap-1", className)}>
        {icon} {os}
      </span>
    )
  }

  if (icon == null) {
    return <span className={className}>{os}</span>
  }

  return (
    <TooltipHelper label={os} tooltipContentProps={{ side: "top" }}>
      <span
        role="img"
        aria-label={os}
        className={classNames("inline-flex cursor-help align-middle", className)}
      >
        {icon}
      </span>
    </TooltipHelper>
  )
}
