import { Button } from "../Button/Button.tsx"
import { Popover as PopoverComponent, PopoverContent, PopoverTrigger } from "./Popover.tsx"
import { preview } from "../../../.storybook/preview.tsx"

const meta = preview.meta({
  title: "Design/Popover",
  component: PopoverComponent,
})
export default meta

export const Popover = meta.story({
  render: () => {
    return (
      <div className="mx-56 my-8">
        <PopoverComponent open>
          <PopoverTrigger asChild>
            <Button>Open popover</Button>
          </PopoverTrigger>
          <PopoverContent className="w-80" aria-label="Popover">
            <div className="grid gap-4">
              <div className="space-y-2">
                <h4 className="leading-none font-medium">Popover</h4>
                <p className="text-sm text-content-secondary">
                  Displays rich content in a portal, triggered by a button.
                </p>
              </div>
            </div>
          </PopoverContent>
        </PopoverComponent>
      </div>
    )
  },
})
