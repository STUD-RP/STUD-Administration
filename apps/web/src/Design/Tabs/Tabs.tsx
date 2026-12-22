import { Tabs as TabsPrimitive } from "radix-ui"
import { classNames } from "../../configuration.ts"

export const Tabs = TabsPrimitive.Root

export interface TabsListProps extends React.ComponentProps<typeof TabsPrimitive.List> {}
export const TabsList: React.FC<TabsListProps> = (props) => {
  const { className, ...rest } = props

  return (
    <TabsPrimitive.List
      className={classNames("no-scrollbar flex max-w-full items-center overflow-x-auto", className)}
      {...rest}
    />
  )
}

export interface TabsTriggerProps extends React.ComponentProps<typeof TabsPrimitive.Trigger> {}
export const TabsTrigger: React.FC<TabsTriggerProps> = (props) => {
  const { className, ...rest } = props

  return (
    <TabsPrimitive.Trigger
      className={classNames(
        "shrink-0 border-b-2 border-transparent px-3 py-2 text-sm font-medium text-content-secondary transition-colors outline-none",
        "hover:text-primary focus-visible:ring-[3px] focus-visible:ring-border-primary/50",
        "data-active:border-border-primary data-active:text-primary",
        "sm:text-base",
        className,
      )}
      {...rest}
    />
  )
}

export interface TabsContentProps extends React.ComponentProps<typeof TabsPrimitive.Content> {}
export const TabsContent: React.FC<TabsContentProps> = (props) => {
  const { className, ...rest } = props

  return (
    <TabsPrimitive.Content
      className={classNames(
        "outline-none",
        "search-tab:flex search-tab:min-h-0 search-tab:flex-1 search-tab:flex-col",
        className,
      )}
      {...rest}
    />
  )
}

export interface TabsHelperTab<Tab extends string> {
  id: Tab
  label: string
  content: React.ReactNode
}

export interface TabsHelperProps<Tab extends string> {
  tabs: ReadonlyArray<TabsHelperTab<Tab>>

  /** Tab shown when the current tab matches none of {@link tabs}. */
  defaultTab: Tab
  currentTab: Tab
  onTabChange: (tab: Tab) => void
}

export const TabsHelper = <Tab extends string>(props: TabsHelperProps<Tab>): React.ReactNode => {
  const { tabs, defaultTab, currentTab, onTabChange } = props

  const isCurrentTabKnown = tabs.some((tab) => {
    return tab.id === currentTab
  })
  const selectedTab = isCurrentTabKnown ? currentTab : defaultTab

  return (
    <Tabs
      value={selectedTab}
      onValueChange={(value) => {
        onTabChange(value as Tab)
      }}
      className="flex flex-col gap-4 search-tab:min-h-0 search-tab:flex-1"
    >
      <div className="sticky top-0 z-20 flex shrink-0 border-b border-border-default bg-background pt-2 print:hidden">
        <TabsList>
          {tabs.map((tab) => {
            return (
              <TabsTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabsTrigger>
            )
          })}
        </TabsList>
      </div>

      {tabs.map((tab) => {
        return (
          <TabsContent key={tab.id} value={tab.id}>
            {tab.content}
          </TabsContent>
        )
      })}
    </Tabs>
  )
}
