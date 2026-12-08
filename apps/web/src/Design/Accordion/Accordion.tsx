import { Accordion as AccordionPrimitive } from "radix-ui"
import { ChevronDownIcon } from "lucide-react"
import { classNames } from "../../configuration.ts"

export type AccordionProps = React.ComponentProps<typeof AccordionPrimitive.Root>
export const Accordion: React.FC<AccordionProps> = (props) => {
  const { className, ...rest } = props

  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={classNames("flex w-full flex-col", className)}
      {...rest}
    />
  )
}

export interface AccordionItemProps extends React.ComponentProps<typeof AccordionPrimitive.Item> {}
export const AccordionItem: React.FC<AccordionItemProps> = (props) => {
  const { className, ...rest } = props

  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={classNames("not-last:border-b not-last:border-border-default", className)}
      {...rest}
    />
  )
}

export interface AccordionTriggerProps extends React.ComponentProps<
  typeof AccordionPrimitive.Trigger
> {
  headingLevel?: "h2" | "h3" | "h4" | "h5" | "h6"
}
export const AccordionTrigger: React.FC<AccordionTriggerProps> = (props) => {
  const { className, children, headingLevel, ...rest } = props

  const HeadingElement = headingLevel ?? "h3"

  return (
    <AccordionPrimitive.Header asChild>
      <HeadingElement className="flex">
        <AccordionPrimitive.Trigger
          data-slot="accordion-trigger"
          className={classNames(
            "group/accordion-trigger relative flex flex-1 items-start gap-2 rounded-md border border-transparent py-4 text-left text-sm font-medium transition-all outline-none hover:underline focus-visible:border-border-primary focus-visible:ring-[3px] focus-visible:ring-border-primary/50 disabled:pointer-events-none disabled:opacity-50",
            {
              "*:data-[slot=accordion-trigger-icon]:text-content-secondary **:data-[slot=accordion-trigger-icon]:size-4": true,
            },
            className,
          )}
          {...rest}
        >
          <ChevronDownIcon
            data-slot="accordion-trigger-icon"
            className="pointer-events-none mt-0.5 shrink-0 transition-transform group-aria-expanded/accordion-trigger:rotate-180"
          />
          {children}
        </AccordionPrimitive.Trigger>
      </HeadingElement>
    </AccordionPrimitive.Header>
  )
}

export interface AccordionContentProps extends React.ComponentProps<
  typeof AccordionPrimitive.Content
> {}
export const AccordionContent: React.FC<AccordionContentProps> = (props) => {
  const { className, children, ...rest } = props

  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="overflow-hidden text-sm font-medium sm:text-base data-open:animate-accordion-down data-closed:animate-accordion-up"
      {...rest}
    >
      <div
        className={classNames(
          "pt-0 pb-4",
          "[&_a:not([data-slot])]:underline [&_a:not([data-slot])]:underline-offset-3 [&_a:not([data-slot])]:hover:text-content-primary",
          "[&_p:not(:last-child)]:mb-4",
          className,
        )}
      >
        {children}
      </div>
    </AccordionPrimitive.Content>
  )
}
