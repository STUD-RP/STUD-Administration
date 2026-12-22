import { preview } from "../../../.storybook/preview.tsx"
import { Button } from "../Button/Button.tsx"
import { DataEmpty as DataEmptyComponent } from "./DataEmpty.tsx"

const meta = preview.meta({
  title: "Design/DataEmpty",
  component: DataEmptyComponent,
})
export default meta

export const DataEmpty = meta.story({})

export const Small = meta.story({
  args: { small: true },
})

export const WithAction = meta.story({
  args: {
    title: "Aucun résultat ne correspond à ces filtres.",
    description: "Modifiez ou réinitialisez les filtres pour voir d'autres résultats.",
    action: <Button>Réinitialiser les filtres</Button>,
  },
})
