import { preview } from "../../../.storybook/preview.tsx"
import { Separator as SeparatorComponent } from "./Separator.tsx"

const meta = preview.meta({
  title: "Design/Separator",
  component: SeparatorComponent,
})
export default meta

export const Separator = meta.story({})

export const Vertical = meta.story({
  args: { orientation: "vertical" },
  decorators: [
    (Story) => {
      return (
        <div className="flex h-10 items-center gap-3">
          <span>Left</span>
          <Story />
          <span>Right</span>
        </div>
      )
    },
  ],
})
