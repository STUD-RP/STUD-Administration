import { preview } from "../../../.storybook/preview.tsx"
import { BrandTitle as BrandTitleComponent } from "./Brand.tsx"

const meta = preview.meta({
  title: "Design/Brand",
  component: BrandTitleComponent,
})
export default meta

export const BrandTitle = meta.story({
  args: { className: "text-4xl" },
})
