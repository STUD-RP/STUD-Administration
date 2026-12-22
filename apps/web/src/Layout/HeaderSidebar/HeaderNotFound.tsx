import { ErrorNotFound } from "../../Design/Error/ErrorNotFound/ErrorNotFound.tsx"
import { Header } from "./Header.tsx"

export interface HeaderNotFoundProps {}
export const HeaderNotFound: React.FC<HeaderNotFoundProps> = () => {
  return (
    <>
      <Header />
      <ErrorNotFound />
    </>
  )
}
