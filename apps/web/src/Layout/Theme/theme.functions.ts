import type { Theme } from "@repo/models/AuthUser"
import {
  THEME_COOKIE_MAX_AGE_SECONDS,
  THEME_COOKIE_NAME,
  THEME_DEFAULT,
  ThemeZod,
} from "@repo/models/AuthUser"
import { getDefaultCatchZod } from "@repo/models/Entity"
import { skipToken, useMutation, useQuery } from "@tanstack/react-query"
import { rootRouteId, useRouteContext } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import { getCookie, setCookie } from "@tanstack/react-start/server"
import * as z from "zod"
import { setAuthUser } from "../../auth.functions.ts"
import { apiClientQuery } from "../../configuration.ts"
import { useAsyncHandler } from "../../Hook/useAsyncHandler.ts"

export const THEME_QUERY_KEY = ["theme"] as const

const GetThemeServerInputZodObject = z.object({
  theme: ThemeZod.nullish(),
})

export const getThemeServer = createServerFn({
  method: "GET",
})
  .validator(GetThemeServerInputZodObject)
  .handler(async ({ data }): Promise<Theme> => {
    return (
      data.theme ?? getDefaultCatchZod(ThemeZod, THEME_DEFAULT).parse(getCookie(THEME_COOKIE_NAME))
    )
  })

const SetThemeServerInputZodObject = z.object({
  theme: ThemeZod,
})

const setThemeServer = createServerFn({
  method: "POST",
})
  .validator(SetThemeServerInputZodObject)
  .handler(async ({ data }): Promise<void> => {
    setCookie(THEME_COOKIE_NAME, data.theme, {
      httpOnly: true,
      secure: true,
      maxAge: THEME_COOKIE_MAX_AGE_SECONDS,
      sameSite: "lax",
      path: "/",
    })
  })

export const useThemeCurrent = (): Theme => {
  const { data: theme = THEME_DEFAULT } = useQuery<Theme>({
    queryKey: THEME_QUERY_KEY,
    queryFn: skipToken,
    staleTime: "static",
  })
  return theme
}

export interface ThemeState {
  theme: Theme
  onThemeChange: (theme: Theme) => Promise<void>
}

export const useTheme = (): ThemeState => {
  const { queryClient, auth } = useRouteContext({ from: rootRouteId })
  const { handleAsync } = useAsyncHandler()
  const theme = useThemeCurrent()
  const updateThemeMutation = useMutation(apiClientQuery.auth.updateTheme.mutationOptions())
  const saveThemeMutation = useMutation({
    scope: { id: "theme" },
    mutationFn: async (themeNext: Theme): Promise<void> => {
      if (auth != null) {
        await updateThemeMutation.mutateAsync({
          body: { theme: themeNext },
          headers: { authorization: auth.authorization },
        })
      }
      await setThemeServer({ data: { theme: themeNext } })
      if (auth != null) {
        setAuthUser(queryClient, { theme: themeNext })
      }
    },
  })

  return {
    theme,
    onThemeChange: async (themeNext) => {
      const themePrevious = theme
      queryClient.setQueryData(THEME_QUERY_KEY, themeNext)
      const isSaved = await handleAsync({
        handle: async () => {
          await saveThemeMutation.mutateAsync(themeNext)
        },
      })
      const isThemeNextDisplayed = queryClient.getQueryData(THEME_QUERY_KEY) === themeNext
      if (!isSaved && isThemeNextDisplayed) {
        queryClient.setQueryData(THEME_QUERY_KEY, themePrevious)
      }
    },
  }
}
