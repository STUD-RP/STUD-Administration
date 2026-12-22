import { getRuntimeConfigurationScript, NAME } from "@repo/utils/configuration"
import { TanStackDevtools } from "@tanstack/react-devtools"
import { FormDevtoolsPanel } from "@tanstack/react-form-devtools"
import type { QueryClient } from "@tanstack/react-query"
import { queryOptions } from "@tanstack/react-query"
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools"
import {
  createRootRouteWithContext,
  HeadContent,
  rootRouteId,
  Scripts,
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import { TableDevtoolsPanel } from "@tanstack/react-table-devtools"
import { IntlProvider } from "use-intl"
import { getAuthQueryOptions } from "../auth.functions.ts"
import { seo } from "../configuration.ts"
import { ErrorNotFound } from "../Design/Error/ErrorNotFound/ErrorNotFound.tsx"
import { Toaster } from "../Design/Toast/Toaster.tsx"
import { getI18nServer, I18N_QUERY_KEY } from "../i18n/i18n.functions.ts"
import {
  createI18nTranslator,
  I18N_STATE_FALLBACK,
  loadI18nMessages,
  withI18nMessages,
} from "../i18n/i18n.ts"
import { getI18nMessagesURL, importI18nMessages } from "../i18n/i18nMessagesImport.ts"
import { TimezoneAutoDetect } from "../i18n/TimezoneAutoDetect.tsx"
import {
  getThemeServer,
  THEME_QUERY_KEY,
  useThemeCurrent,
} from "../Layout/Theme/theme.functions.ts"
import type { NavigationItemKey } from "../Layout/HeaderSidebar/useNavigation.tsx"
import stylesCss from "../styles.css?url"

interface RootDocumentProps extends React.PropsWithChildren {}
const RootDocument = (props: RootDocumentProps): React.ReactNode => {
  const { children } = props

  const context = Route.useRouteContext()
  const i18n = context.i18n ?? I18N_STATE_FALLBACK
  const theme = useThemeCurrent()

  return (
    <html lang={i18n.locale} data-theme={theme} spellCheck={false}>
      <head>
        <HeadContent />
      </head>

      <body>
        <IntlProvider {...withI18nMessages(i18n)}>
          <Toaster />
          <TimezoneAutoDetect
            currentTimezone={i18n.timeZone}
            isTimezoneAutoDetected={i18n.timezoneAutoDetected}
            isTimezoneSaved={i18n.timezoneSaved}
          />

          {children}
        </IntlProvider>

        <TanStackDevtools
          config={{
            position: "middle-right",
          }}
          plugins={[
            {
              name: "TanStack Router",
              render: <TanStackRouterDevtoolsPanel />,
            },
            {
              name: "TanStack Query",
              render: <ReactQueryDevtoolsPanel />,
            },
            {
              name: "TanStack Form",
              render: <FormDevtoolsPanel />,
            },
            {
              name: "TanStack Table",
              render: <TableDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}

export interface RouterContext {
  queryClient: QueryClient
  sidebarActiveKey: NavigationItemKey | null
}

const LAYOUT_ROUTE_IDS = [rootRouteId, "/auth", "/user"] as const

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async ({ context }) => {
    const auth = await context.queryClient.query({ ...getAuthQueryOptions, staleTime: "static" })
    const [i18n] = await Promise.all([
      context.queryClient.query(
        queryOptions({
          staleTime: "static",
          queryKey: I18N_QUERY_KEY,
          queryFn: async () => {
            return await getI18nServer({
              data: {
                i18nLocale: auth?.user.i18nLocale,
                timezone: auth?.user.timezone,
                timezoneAutoDetected: auth?.user.timezoneAutoDetected,
              },
            })
          },
        }),
      ),
      context.queryClient.query(
        queryOptions({
          staleTime: "static",
          queryKey: THEME_QUERY_KEY,
          queryFn: async () => {
            return await getThemeServer({ data: { theme: auth?.user.theme } })
          },
        }),
      ),
    ])
    await loadI18nMessages(i18n.locale, importI18nMessages)
    return { auth, i18n }
  },
  head: ({ match, matches }) => {
    const i18n = match.context.i18n ?? I18N_STATE_FALLBACK
    const t = createI18nTranslator(i18n)
    const lastRouteId = matches.at(-1)?.routeId
    const isNotFound = LAYOUT_ROUTE_IDS.some((layoutRouteId) => {
      return layoutRouteId === lastRouteId
    })
    const i18nMessagesURL = getI18nMessagesURL(i18n.locale)
    return {
      meta: seo({
        title: isNotFound ? `${t("errors.pageNotFound")} | ${NAME}` : NAME,
        description: t("meta.description", { name: NAME }),
      }),
      links: [
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "stylesheet", href: stylesCss },
        ...(i18nMessagesURL == null
          ? []
          : [
              {
                rel: "preload",
                href: i18nMessagesURL,
                as: "fetch",
                crossOrigin: "anonymous",
              } as const,
            ]),
      ],
      scripts: [{ children: getRuntimeConfigurationScript() }],
    }
  },
  shellComponent: RootDocument,
  notFoundComponent: ErrorNotFound,
})
