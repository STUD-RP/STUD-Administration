import { classNames } from "../../configuration.ts"
import { TooltipHelper } from "../Tooltip/Tooltip.tsx"
import { BraveIcon } from "./BraveIcon.tsx"
import { ChromeIcon } from "./ChromeIcon.tsx"
import { EdgeIcon } from "./EdgeIcon.tsx"
import { FirefoxIcon } from "./FirefoxIcon.tsx"
import { OperaIcon } from "./OperaIcon.tsx"
import { SafariIcon } from "./SafariIcon.tsx"
import { SamsungInternetIcon } from "./SamsungInternetIcon.tsx"

type WebBrowserKnown =
  | "Brave"
  | "Chrome"
  | "Edge"
  | "Firefox"
  | "Opera"
  | "Safari"
  | "Samsung Internet"

export interface WebBrowserDisplayProps {
  browser?: string
  size?: number
  withLabel?: boolean
  className?: string
}

export const WebBrowserDisplay: React.FC<WebBrowserDisplayProps> = (props) => {
  const { browser = "", size = 32, withLabel = true, className } = props

  const browserLower = browser.toLowerCase()

  /**
   * @see https://docs.uaparser.dev/info/browser/name.html
   */
  const browsersKnown: Record<
    WebBrowserKnown,
    {
      matchers: string[]
      icon: React.ReactNode
    }
  > = {
    Brave: {
      matchers: ["brave"],
      icon: <BraveIcon width={size} height={size} />,
    },
    Chrome: {
      matchers: ["chrome", "chromium", "chrome headless", "chrome webview", "mobile chrome"],
      icon: <ChromeIcon width={size} height={size} />,
    },
    Edge: {
      matchers: ["edge"],
      icon: <EdgeIcon width={size} height={size} />,
    },
    Firefox: {
      matchers: ["firefox", "firefox focus", "firefox reality", "mobile firefox"],
      icon: <FirefoxIcon width={size} height={size} />,
    },
    Opera: {
      matchers: [
        "opera",
        "opera coast",
        "opera gx",
        "opera mini",
        "opera mobi",
        "opera tablet",
        "opera touch",
      ],
      icon: <OperaIcon width={size} height={size} />,
    },
    Safari: {
      matchers: ["safari", "mobile safari"],
      icon: <SafariIcon width={size} height={size} />,
    },
    "Samsung Internet": {
      matchers: ["samsung internet"],
      icon: <SamsungInternetIcon width={size} height={size} />,
    },
  }

  const icon = Object.entries(browsersKnown).find(([key, value]) => {
    return value.matchers.includes(browserLower) || browserLower === key.toLowerCase()
  })?.[1].icon

  if (withLabel) {
    return (
      <span className={classNames("flex items-center gap-1", className)}>
        {icon} {browser}
      </span>
    )
  }

  if (icon == null) {
    return <span className={className}>{browser}</span>
  }

  return (
    <TooltipHelper label={browser} tooltipContentProps={{ side: "top" }}>
      <span
        role="img"
        aria-label={browser}
        className={classNames("inline-flex cursor-help align-middle", className)}
      >
        {icon}
      </span>
    </TooltipHelper>
  )
}
