import type { UserLastConnection as UserLastConnectionValue } from "@repo/models/AuthUser"
import { expect } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { UserLastConnection } from "./UserLastConnection.tsx"

const LAST_CONNECTION_LABEL = "Dernière connexion"
const LAST_USED = new Date("2026-12-08T11:59:00.000Z")
const LAST_USED_LABEL = "8 déc. 2026 à 12:59"

const getLastConnection = (
  device: Pick<UserLastConnectionValue, "operatingSystemName" | "browserName">,
): UserLastConnectionValue => {
  return { lastUsed: LAST_USED, ...device }
}

const meta = preview.meta({
  title: "User/UserLastConnection",
  component: UserLastConnection,
  decorators: [
    (Story) => {
      return (
        <div role="group" aria-label={LAST_CONNECTION_LABEL}>
          <Story />
        </div>
      )
    },
  ],
})
export default meta

export const KnownDevice = meta.story({
  args: {
    lastConnection: getLastConnection({ operatingSystemName: "Ubuntu", browserName: "Firefox" }),
  },
})

KnownDevice.test(
  "should name the operating system and the browser shown as icons",
  async ({ canvas }) => {
    // Arrange - Given
    const deviceNames = ["Ubuntu", "Firefox"]

    // Act - When
    const output = await Promise.all(
      deviceNames.map(async (name) => {
        return await canvas.findByRole("img", { name })
      }),
    )

    // Assert - Then
    for (const deviceIcon of output) {
      await expect(deviceIcon).toBeVisible()
    }
    await expect(
      await canvas.findByRole("group", { name: LAST_CONNECTION_LABEL }),
    ).toHaveTextContent(`${LAST_USED_LABEL} sur avec`)
  },
)

export const MobileDevice = meta.story({
  args: {
    lastConnection: getLastConnection({ operatingSystemName: "iOS", browserName: "Mobile Safari" }),
  },
})

MobileDevice.test(
  "should name the operating system and the browser of a phone shown as icons",
  async ({ canvas }) => {
    // Arrange - Given
    const deviceNames = ["iOS", "Mobile Safari"]

    // Act - When
    const output = await Promise.all(
      deviceNames.map(async (name) => {
        return await canvas.findByRole("img", { name })
      }),
    )

    // Assert - Then
    for (const deviceIcon of output) {
      await expect(deviceIcon).toBeVisible()
    }
  },
)

export const UnknownDevice = meta.story({
  args: {
    lastConnection: getLastConnection({ operatingSystemName: "Haiku", browserName: "NetSurf" }),
  },
})

UnknownDevice.test(
  "should write the name of an operating system and a browser that have no icon",
  async ({ canvas }) => {
    // Arrange - Given
    const lastConnection = await canvas.findByRole("group", { name: LAST_CONNECTION_LABEL })

    // Act - When
    const output = lastConnection.textContent

    // Assert - Then
    const expected = `${LAST_USED_LABEL} sur Haiku avec NetSurf`
    await expect(output).toBe(expected)
    await expect(canvas.queryByRole("img")).toBeNull()
  },
)

export const OperatingSystemOnly = meta.story({
  args: {
    lastConnection: getLastConnection({ operatingSystemName: "Haiku", browserName: null }),
  },
})

OperatingSystemOnly.test("should leave an unknown browser out", async ({ canvas }) => {
  // Arrange - Given
  const lastConnection = await canvas.findByRole("group", { name: LAST_CONNECTION_LABEL })

  // Act - When
  const output = lastConnection.textContent

  // Assert - Then
  const expected = `${LAST_USED_LABEL} sur Haiku`
  await expect(output).toBe(expected)
})

export const BrowserOnly = meta.story({
  args: {
    lastConnection: getLastConnection({ operatingSystemName: null, browserName: "NetSurf" }),
  },
})

BrowserOnly.test("should leave an unknown operating system out", async ({ canvas }) => {
  // Arrange - Given
  const lastConnection = await canvas.findByRole("group", { name: LAST_CONNECTION_LABEL })

  // Act - When
  const output = lastConnection.textContent

  // Assert - Then
  const expected = `${LAST_USED_LABEL} avec NetSurf`
  await expect(output).toBe(expected)
})

export const NoDevice = meta.story({
  args: {
    lastConnection: getLastConnection({ operatingSystemName: null, browserName: null }),
  },
})

NoDevice.test("should only tell when the user last connected", async ({ canvas }) => {
  // Arrange - Given
  const lastConnection = await canvas.findByRole("group", { name: LAST_CONNECTION_LABEL })

  // Act - When
  const output = lastConnection.textContent

  // Assert - Then
  const expected = LAST_USED_LABEL
  await expect(output).toBe(expected)
})

export const NeverConnected = meta.story({
  args: { lastConnection: null },
})

NeverConnected.test("should show nothing for a user who never connected", async ({ canvas }) => {
  // Arrange - Given
  const name = LAST_CONNECTION_LABEL

  // Act - When
  const output = await canvas.findByRole("group", { name })

  // Assert - Then
  await expect(output).toBeEmptyDOMElement()
})
