import { Ban } from "lucide-react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"

export interface DataErrorProps {
  small?: boolean
}
export const DataError: React.FC<DataErrorProps> = (props) => {
  const { small = false } = props
  const t = useTranslations()

  return (
    <div className="flex flex-col items-center justify-center whitespace-normal text-state-error">
      <Ban
        className={classNames({
          "size-10": !small,
          "size-8": small,
        })}
      />
      <h2
        className={classNames("my-2 w-80 text-center font-medium", {
          "text-xl sm:text-2xl": !small,
          "text-base": small,
        })}
      >
        {t("errors.requestError")}
      </h2>
    </div>
  )
}
