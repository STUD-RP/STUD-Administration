import { Toaster as ToasterSonner } from "sonner"
import { SpinnerIcon } from "../Spinner/Spinner.tsx"

export type ToasterProps = React.ComponentProps<typeof ToasterSonner>
export const Toaster: React.FC<ToasterProps> = (props) => {
  return (
    <ToasterSonner
      richColors
      closeButton
      position="top-center"
      icons={{
        loading: <SpinnerIcon size={20} />,
      }}
      toastOptions={{
        style: {
          "--normal-bg": "var(--color-white)",
          "--normal-border": "var(--color-border-default)",
          "--normal-text": "var(--color-content-primary)",
          "--gray2": "var(--color-background-gray)",
          "--gray5": "var(--color-border-default)",

          "--error-bg": "color-mix(in oklab, var(--color-state-error) 20%, var(--color-white))",
          "--error-border": "color-mix(in oklab, var(--color-state-error) 35%, var(--color-white))",
          "--error-text": "var(--color-state-error-strong)",

          "--success-bg": "color-mix(in oklab, var(--color-state-success) 20%, var(--color-white))",
          "--success-border":
            "color-mix(in oklab, var(--color-state-success) 35%, var(--color-white))",
          "--success-text": "var(--color-state-success-strong)",

          "--info-bg": "color-mix(in oklab, var(--color-state-info) 20%, var(--color-white))",
          "--info-border": "color-mix(in oklab, var(--color-state-info) 35%, var(--color-white))",
          "--info-text": "var(--color-state-info-strong)",

          "--warning-bg": "color-mix(in oklab, var(--color-state-warning) 20%, var(--color-white))",
          "--warning-border":
            "color-mix(in oklab, var(--color-state-warning) 35%, var(--color-white))",
          "--warning-text": "var(--color-state-warning-strong)",
        } as React.CSSProperties,
        classNames: {
          toast: "items-start! gap-3!",
          icon: "h-6! w-5! motion-reduce:[&>svg]:transform-none! motion-reduce:[&>svg]:opacity-100!",
          content: "gap-0.5! font-sans text-base",
          title: "leading-6! font-semibold!",
          description: "text-sm! leading-5! text-inherit! tabular-nums opacity-80",
        },
      }}
      {...props}
    />
  )
}
