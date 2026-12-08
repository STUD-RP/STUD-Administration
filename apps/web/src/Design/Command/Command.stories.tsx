import { Calculator, Calendar, Smile } from "lucide-react"
import { preview } from "../../../.storybook/preview.tsx"
import {
  Command as CommandComponent,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "./Command.tsx"

const meta = preview.meta({
  title: "Design/Command",
  component: CommandComponent,
})
export default meta

export const Command = meta.story({
  render: () => {
    return (
      <CommandComponent className="rounded-lg border border-border-default shadow-md md:min-w-112.5">
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          <CommandItem>
            <Calendar />
            <span>Calendar</span>
          </CommandItem>
          <CommandItem>
            <Smile />
            <span>Search Emoji</span>
          </CommandItem>
          <CommandItem disabled>
            <Calculator />
            <span>Calculator</span>
          </CommandItem>
        </CommandList>
      </CommandComponent>
    )
  },
})
