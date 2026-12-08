import { createContext, useContext, useMemo } from "react"
import type { UseBooleanOutput } from "../../Hook/useBoolean.ts"
import { useBoolean } from "../../Hook/useBoolean.ts"

interface HeaderSidebarContextValue {
  mobileSidebar: UseBooleanOutput
  desktopSidebar: UseBooleanOutput
}

const HeaderSidebarContext = createContext<HeaderSidebarContextValue | null>(null)

export const useHeaderSidebar = (): HeaderSidebarContextValue => {
  const context = useContext(HeaderSidebarContext)
  if (context == null) {
    throw new Error('"useHeaderSidebar" must be used within a "HeaderSidebarProvider".')
  }
  return context
}

export interface HeaderSidebarProviderProps extends React.PropsWithChildren {}
export const HeaderSidebarProvider: React.FC<HeaderSidebarProviderProps> = (props) => {
  const { children } = props

  const mobileSidebar = useBoolean({ initialValue: false })
  const desktopSidebar = useBoolean({ initialValue: true })

  const value = useMemo(() => {
    return { mobileSidebar, desktopSidebar }
  }, [mobileSidebar, desktopSidebar])

  return <HeaderSidebarContext.Provider value={value}>{children}</HeaderSidebarContext.Provider>
}
