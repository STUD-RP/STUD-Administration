import { Spinner } from "../Design/Spinner/Spinner.tsx"
import { MainLayout } from "./MainLayout/MainLayout.tsx"

export interface PagePendingFallbackProps {}
export const PagePendingFallback: React.FC<PagePendingFallbackProps> = () => {
  return (
    <MainLayout center>
      <Spinner />
    </MainLayout>
  )
}
