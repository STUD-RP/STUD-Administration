import { Separator as SeparatorPrimitive } from "radix-ui"
import { classNames } from "../../configuration.ts"

export interface SeparatorProps extends React.ComponentProps<typeof SeparatorPrimitive.Root> {}
export const Separator: React.FC<SeparatorProps> = (props) => {
  const { className, orientation = "horizontal", decorative = true, ...rest } = props

  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={classNames(
        "shrink-0 bg-gray data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        className,
      )}
      {...rest}
    />
  )
}
