import { USER_THEO_MOCK } from "@repo/models/mock/AuthUser"
import { expect, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { MainLayout } from "../MainLayout/MainLayout.tsx"
import { Header } from "./Header.tsx"
import { HeaderSidebar as HeaderSidebarComponent } from "./HeaderSidebar.tsx"
import { HeaderSidebarProvider } from "./HeaderSidebarContext.tsx"

const meta = preview.meta({
  title: "Layout/HeaderSidebar",
  component: HeaderSidebarComponent,
  args: {
    user: { ...USER_THEO_MOCK, timezoneAutoDetected: true },
    children: (
      <>
        <Header title="Page title" />
        <MainLayout className="p-4">Page content</MainLayout>
      </>
    ),
  },
  parameters: {
    layout: "fullscreen",
    tanstack: {
      router: {
        route: { path: "/user/users" },
        context: { sidebarActiveKey: "users" },
      },
    },
  },
  decorators: [
    (Story) => {
      return (
        <HeaderSidebarProvider>
          <Story />
        </HeaderSidebarProvider>
      )
    },
  ],
})
export default meta

export const HeaderSidebar = meta.story({})

HeaderSidebar.test("should mark the sidebar item of the current page", async ({ canvas }) => {
  // Arrange - Given
  const link = await canvas.findByRole("link", { name: "Utilisateurs" })

  // Act - When
  const output = link.getAttribute("aria-current")

  // Assert - Then
  const expected = "page"
  await expect(output).toBe(expected)
})

HeaderSidebar.test("should link the sidebar item to its page", async ({ canvas }) => {
  // Arrange - Given
  const name = "Utilisateurs"

  // Act - When
  const output = await canvas.findByRole("link", { name })

  // Assert - Then
  const expected = "/user/users"
  await expect(output).toHaveAttribute("href", expected)
})

HeaderSidebar.test("should display the page title in the header", async ({ canvas }) => {
  // Arrange - Given
  const header = within(await canvas.findByRole("banner"))

  // Act - When
  const output = await header.findByRole("heading", { name: "Page title" })

  // Assert - Then
  await expect(output).toBeVisible()
})

HeaderSidebar.test(
  "should hide the sidebar when it is closed from the header",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const closeButton = await canvas.findByRole("button", { name: "Fermer le menu latéral" })

    // Act - When
    await userEvent.click(closeButton)

    // Assert - Then
    await expect(
      await canvas.findByRole("button", { name: "Ouvrir le menu latéral" }),
    ).toBeVisible()
  },
)

export const Mobile = meta.story({
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
})

Mobile.test(
  "should open the sidebar from the header on a small screen",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const openButton = await canvas.findByRole("button", { name: "Ouvrir le menu latéral" })

    // Act - When
    await userEvent.click(openButton)

    // Assert - Then
    const sidebar = within(await body.findByRole("dialog", { name: "Menu latéral" }))
    const link = await sidebar.findByRole("link", { name: "Utilisateurs" })
    await waitFor(async () => {
      await expect(link).toBeVisible()
    })
  },
)
