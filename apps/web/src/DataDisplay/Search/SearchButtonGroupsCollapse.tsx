import { ChevronsDownUp, ChevronsUpDown } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../../Design/Button/Button.tsx"
import { TooltipHelper } from "../../Design/Tooltip/Tooltip.tsx"

export interface SearchButtonGroupsCollapseProps {
  areAllGroupsCollapsed: boolean
  onToggle: () => void
}
export const SearchButtonGroupsCollapse: React.FC<SearchButtonGroupsCollapseProps> = (props) => {
  const { areAllGroupsCollapsed, onToggle } = props
  const t = useTranslations()

  const label = areAllGroupsCollapsed ? t("data.expandAllGroups") : t("data.collapseAllGroups")

  return (
    <TooltipHelper label={label}>
      <Button
        variant="subtle"
        type="button"
        className="px-1"
        aria-expanded={!areAllGroupsCollapsed}
        aria-label={label}
        onClick={onToggle}
      >
        {areAllGroupsCollapsed ? <ChevronsUpDown size={18} /> : <ChevronsDownUp size={18} />}
      </Button>
    </TooltipHelper>
  )
}
