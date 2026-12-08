import { preview } from "../../../.storybook/preview.tsx"
import { DataEmpty as DataEmptyComponent } from "./DataEmpty.tsx"

const meta = preview.meta({
  title: "Design/DataEmpty",
  component: DataEmptyComponent,
})
export default meta

export const DataEmpty = meta.story({})

export const Small = meta.story({
  args: { small: true },
})
