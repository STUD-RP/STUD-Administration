import { Inbox } from "lucide-react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"

export interface DataEmptyProps {
  small?: boolean
  className?: string
  icon?: React.ReactNode
  title?: string
  description?: string
}
export const DataEmpty: React.FC<DataEmptyProps> = (props) => {
  const { small = false, className, icon, title, description } = props
  const t = useTranslations()

  return (
    <div
      className={classNames(
        "flex flex-col items-center justify-center whitespace-normal",
        className,
      )}
    >
      {icon ?? (
        <Inbox
          className={classNames({
            "size-10": !small,
            "size-8": small,
          })}
        />
      )}
      <h2
        className={classNames("my-2 w-52 text-center font-medium", {
          "text-xl sm:text-2xl": !small,
          "text-base": small,
        })}
      >
        {title ?? t("data.empty")}
      </h2>
      {description == null ? (
        <></>
      ) : (
        <p className="text-center text-sm text-content-secondary">{description}</p>
      )}
    </div>
  )
}
