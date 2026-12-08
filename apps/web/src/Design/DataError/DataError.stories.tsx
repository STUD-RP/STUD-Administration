import { DataError as DataErrorComponent } from "./DataError.tsx"
import { preview } from "../../../.storybook/preview.tsx"

const meta = preview.meta({
  title: "Design/DataError",
  component: DataErrorComponent,
})
export default meta

export const DataError = meta.story({})
