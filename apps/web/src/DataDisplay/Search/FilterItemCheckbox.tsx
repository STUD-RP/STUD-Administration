import { FormCheckbox } from "../../Design/Form/FormCheckbox.tsx"

export interface FilterItemCheckboxProps {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}
export const FilterItemCheckbox: React.FC<FilterItemCheckboxProps> = (props) => {
  const { label, checked, onCheckedChange } = props
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-content-primary">
      <FormCheckbox checked={checked} onCheckedChange={onCheckedChange} />
      {label}
    </label>
  )
}
