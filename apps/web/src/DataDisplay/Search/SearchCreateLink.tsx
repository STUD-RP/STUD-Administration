import type { LinkProps } from "@tanstack/react-router"
import { Link } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { Button } from "../../Design/Button/Button.tsx"

export interface SearchCreateLinkProps {
  to: LinkProps["to"]
  label: string
}
export const SearchCreateLink: React.FC<SearchCreateLinkProps> = (props) => {
  const { to, label } = props

  return (
    <Button className="shrink-0 gap-0 px-1.5 sm:gap-2 sm:px-4" asChild>
      <Link to={to}>
        <Plus size={18} />
        <span className="sr-only whitespace-nowrap sm:not-sr-only">{label}</span>
      </Link>
    </Button>
  )
}
