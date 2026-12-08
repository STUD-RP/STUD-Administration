import { preview } from "../../../.storybook/preview.tsx"
import { Skeleton as SkeletonComponent } from "./Skeleton.tsx"

const meta = preview.meta({
  title: "Design/Skeleton",
})
export default meta

export const Skeleton = meta.story({
  render: () => {
    return (
      <div className="flex items-center space-x-4">
        <SkeletonComponent className="size-12 rounded-full" />
        <div className="space-y-2">
          <SkeletonComponent className="h-4 w-62.5" />
          <SkeletonComponent className="h-4 w-50" />
        </div>
      </div>
    )
  },
})
