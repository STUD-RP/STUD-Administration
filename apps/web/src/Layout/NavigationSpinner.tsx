import { useRouterState } from "@tanstack/react-router"
import { Spinner } from "../Design/Spinner/Spinner.tsx"

export interface NavigationSpinnerProps {}
export const NavigationSpinner: React.FC<NavigationSpinnerProps> = () => {
  const isNavigating = useRouterState({
    select: (state) => {
      return state.isLoading || state.status === "pending"
    },
  })

  if (!isNavigating) {
    return <></>
  }

  return (
    <div className="pointer-events-none absolute top-0 left-0 z-60 h-80 w-full select-none">
      <div className="absolute top-0 h-80 w-full -translate-y-1/2 animate-in rounded-[100%] bg-primary/25 blur-3xl duration-500 fade-in-0" />
      <div className="absolute top-6 left-1/2 -translate-x-1/2 animate-in rounded-full bg-white/75 p-2 shadow-lg backdrop-blur-lg duration-300 fade-in-0 slide-in-from-top-6">
        <Spinner size={32} />
      </div>
    </div>
  )
}
