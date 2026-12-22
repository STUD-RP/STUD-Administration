import { expect, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { WebBrowserDisplay } from "./WebBrowserDisplay.tsx"

const BROWSERS_WITH_ICON = [
  "Chrome",
  "Firefox",
  "Safari",
  "Mobile Safari",
  "Mobile Chrome",
  "Edge",
  "Opera",
  "Brave",
  "Samsung Internet",
]

const meta = preview.meta({
  title: "Design/WebBrowserDisplay",
  component: WebBrowserDisplay,
})
export default meta

export const Brave = meta.story({
  args: {
    browser: "Brave",
  },
})

export const Chrome = meta.story({
  args: {
    browser: "Chrome",
  },
})

Chrome.test("should write the name of the browser", async ({ canvas }) => {
  // Arrange - Given
  const name = "Chrome"

  // Act - When
  const output = await canvas.findByText(name)

  // Assert - Then
  await expect(output).toBeVisible()
})

export const Edge = meta.story({
  args: {
    browser: "Edge",
  },
})

export const Firefox = meta.story({
  args: {
    browser: "Firefox",
  },
})

export const Opera = meta.story({
  args: {
    browser: "Opera",
  },
})

export const Safari = meta.story({
  args: {
    browser: "Safari",
  },
})

export const SamsungInternet = meta.story({
  args: {
    browser: "Samsung Internet",
  },
})

export const WithoutLabel = meta.story({
  args: {
    browser: "Chrome",
    withLabel: false,
  },
})

WithoutLabel.test(
  "should tell the name of the browser when its icon is hovered",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const name = "Chrome"
    const icon = await canvas.findByRole("img", { name })
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.hover(icon)

    // Assert - Then
    const output = await body.findByRole("tooltip")
    await expect(output).toHaveTextContent(name)
  },
)

export const WithoutLabelEveryIcon = meta.story({
  args: {
    withLabel: false,
  },
  render: (args) => {
    return (
      <ul className="flex items-center gap-2">
        {BROWSERS_WITH_ICON.map((browser) => {
          return (
            <li key={browser}>
              <WebBrowserDisplay {...args} browser={browser} />
            </li>
          )
        })}
      </ul>
    )
  },
})

WithoutLabelEveryIcon.test("should name the icon of each browser after it", async ({ canvas }) => {
  // Arrange - Given
  const names = BROWSERS_WITH_ICON

  // Act - When
  const output = await Promise.all(
    names.map(async (name) => {
      return await canvas.findByRole("img", { name })
    }),
  )

  // Assert - Then
  for (const icon of output) {
    await expect(icon).toBeVisible()
  }
  await expect(await canvas.findAllByRole("img")).toHaveLength(names.length)
})

export const WithoutLabelUnknown = meta.story({
  args: {
    browser: "NetSurf",
    withLabel: false,
  },
})

WithoutLabelUnknown.test(
  "should write the name of a browser that has no icon",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "NetSurf"

    // Act - When
    const output = await canvas.findByText(name)

    // Assert - Then
    await expect(output).toBeVisible()
    await expect(canvas.queryByRole("img")).toBeNull()
  },
)

export const WithoutLabelNoName = meta.story({
  args: {
    withLabel: false,
  },
})

WithoutLabelNoName.test(
  "should show nothing when the browser has no name",
  async ({ canvas, canvasElement }) => {
    // Arrange - Given
    const story = canvasElement

    // Act - When
    const output = story.textContent

    // Assert - Then
    const expected = ""
    await expect(output).toBe(expected)
    await expect(canvas.queryByRole("img")).toBeNull()
  },
)
