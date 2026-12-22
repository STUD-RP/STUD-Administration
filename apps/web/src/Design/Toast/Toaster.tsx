import { Toaster as ToasterSonner } from "sonner"
import { SpinnerIcon } from "../Spinner/Spinner.tsx"

export type ToasterProps = React.ComponentProps<typeof ToasterSonner>
export const Toaster: React.FC<ToasterProps> = (props) => {
  return (
    <ToasterSonner
      theme="light"
      richColors
      closeButton
      position="top-center"
      icons={{
        loading: <SpinnerIcon size={20} />,
      }}
      toastOptions={{
        style: {
          "--error-bg": "color-mix(in oklab, var(--color-state-error) 20%, white)",
          "--error-text": "color-mix(in oklab, var(--color-state-error) 90%, black)",

          "--success-bg": "color-mix(in oklab, var(--color-state-success) 20%, white)",
          "--success-text": "var(--color-state-success-strong)",

          "--info-bg": "color-mix(in oklab, var(--color-state-info) 20%, white)",
          "--info-text": "color-mix(in oklab, var(--color-state-info) 75%, black)",

          "--warning-bg": "color-mix(in oklab, var(--color-state-warning) 20%, white)",
          "--warning-text": "var(--color-state-warning-strong)",
        } as React.CSSProperties,
        classNames: {
          toast: "items-start! gap-3!",
          icon: "h-6! w-5! motion-reduce:[&>svg]:transform-none! motion-reduce:[&>svg]:opacity-100!",
          content: "gap-0.5! font-sans text-base",
          title: "leading-6! font-semibold!",
          description: "text-sm! leading-5! tabular-nums opacity-80",
        },
      }}
      {...props}
    />
  )
}
