import { expect, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { OperatingSystemDisplay } from "./OperatingSystemDisplay.tsx"

const OPERATING_SYSTEMS_WITH_ICON = ["Windows", "Linux", "macOS", "iOS", "Android"]

const meta = preview.meta({
  title: "Design/OperatingSystemDisplay",
  component: OperatingSystemDisplay,
})
export default meta

export const Android = meta.story({
  args: {
    os: "Android",
  },
})

Android.test("should write the name of the operating system", async ({ canvas }) => {
  // Arrange - Given
  const name = "Android"

  // Act - When
  const output = await canvas.findByText(name)

  // Assert - Then
  await expect(output).toBeVisible()
})

export const IOS = meta.story({
  args: {
    os: "iOS",
  },
})

export const Linux = meta.story({
  args: {
    os: "Linux",
  },
})

export const MacOS = meta.story({
  args: {
    os: "macOS",
  },
})

export const Microsoft = meta.story({
  args: {
    os: "Windows",
  },
})

export const WithoutLabel = meta.story({
  args: {
    os: "Windows",
    withLabel: false,
  },
})

WithoutLabel.test(
  "should tell the name of the operating system when its icon is hovered",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const name = "Windows"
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
        {OPERATING_SYSTEMS_WITH_ICON.map((os) => {
          return (
            <li key={os}>
              <OperatingSystemDisplay {...args} os={os} />
            </li>
          )
        })}
      </ul>
    )
  },
})

WithoutLabelEveryIcon.test(
  "should name the icon of each operating system after it",
  async ({ canvas }) => {
    // Arrange - Given
    const names = OPERATING_SYSTEMS_WITH_ICON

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
  },
)

export const WithoutLabelUnknown = meta.story({
  args: {
    os: "Haiku",
    withLabel: false,
  },
})

WithoutLabelUnknown.test(
  "should write the name of an operating system that has no icon",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "Haiku"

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
  "should show nothing when the operating system has no name",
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
