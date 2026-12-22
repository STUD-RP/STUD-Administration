import type { Theme } from "@repo/models/AuthUser"
import { THEME_DEFAULT, THEMES, ThemeZod } from "@repo/models/AuthUser"
import { I18N_LOCALE_DEFAULT } from "@repo/models/I18n"
import { capitalize } from "@repo/utils/string"
import addonA11y from "@storybook/addon-a11y"
import addonDocs from "@storybook/addon-docs"
import addonVitest from "@storybook/addon-vitest"
import { definePreview } from "@storybook/tanstack-react"
import {
  QueryClient,
  QueryClientProvider,
  queryOptions,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { IntlProvider } from "use-intl"
import { Toaster } from "../src/Design/Toast/Toaster.tsx"
import { getIntlConfig } from "../src/i18n/i18n.ts"
import "../src/styles.css"

const queryClient = new QueryClient()

const THEME_TOOLBAR_ICONS = {
  system: "browser",
  light: "sun",
  dark: "moon",
} as const satisfies Record<Theme, string>

interface IntlProviderDecoratorProps extends React.PropsWithChildren {
  now?: Date
}
const IntlProviderDecorator: React.FC<IntlProviderDecoratorProps> = (props) => {
  const { children, now } = props

  const i18nQuery = useSuspenseQuery(
    queryOptions({
      queryKey: ["i18n"],
      queryFn: async () => {
        return await getIntlConfig(I18N_LOCALE_DEFAULT)
      },
    }),
  )

  return (
    <IntlProvider {...i18nQuery.data} now={now}>
      {children}
    </IntlProvider>
  )
}

export const preview = definePreview({
  addons: [addonA11y(), addonVitest(), addonDocs()],
  globalTypes: {
    theme: {
      description: "Color theme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: THEMES.map((theme) => {
          return { value: theme, title: capitalize(theme), icon: THEME_TOOLBAR_ICONS[theme] }
        }),
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: THEME_DEFAULT,
  },
  parameters: {
    a11y: {
      test: "error",
      options: { iframes: false, resultTypes: ["violations", "incomplete"] },
    },
    controls: {
      disableSaveFromUI: true,
      matchers: {
        color: /(background|color)$/iu,
        date: /date$/iu,
      },
    },
  },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset["theme"] = ThemeZod.parse(context.globals["theme"])
      return (
        <QueryClientProvider client={queryClient}>
          <IntlProviderDecorator now={context.parameters["intlNow"]}>
            <Toaster key={context.id} />

            <Story />
          </IntlProviderDecorator>
        </QueryClientProvider>
      )
    },
  ],
  beforeEach: () => {
    toast.dismiss()
  },
})

export default preview
