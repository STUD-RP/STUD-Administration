import { Pagination as PaginationComponent } from "./Pagination.tsx"
import { preview } from "../../../.storybook/preview.tsx"
import { fn } from "storybook/test"

const meta = preview.meta({
  title: "Design/Pagination",
  component: PaginationComponent,
})
export default meta

export const Pagination = meta.story({
  args: {
    goToPage: fn(),
    paginationInformation: {
      page: 2,
      totalItems: 55,
      itemsPerPage: 10,
      itemsLength: 10,
    },
  },
})
