import type { Association } from "@repo/models/Association"
import type { CommissionTotals } from "@repo/models/Payment"
import { useFormatter, useTranslations } from "use-intl"
import { Skeleton } from "../../../Design/Skeleton/Skeleton.tsx"
import { PriceDisplay } from "../../../i18n/PriceDisplay/PriceDisplay.tsx"

interface CommissionTotalProps extends React.PropsWithChildren {
  label: string
  details?: React.ReactNode
}
const CommissionTotal: React.FC<CommissionTotalProps> = (props) => {
  const { label, details, children } = props

  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-border-default bg-white px-3 py-2 sm:px-4 sm:py-3">
      <dt className="truncate text-xs font-medium text-content-secondary sm:text-sm">{label}</dt>
      <dd className="text-lg font-semibold text-content-primary tabular-nums sm:text-xl">
        {children}
      </dd>
      {details == null ? (
        <></>
      ) : (
        <dd className="text-xs text-content-secondary tabular-nums">{details}</dd>
      )}
    </div>
  )
}

export interface CommissionTotalsDisplayProps {
  /** `undefined` until they are loaded. */
  totals: CommissionTotals | undefined

  /** Left out when the totals span several associations. */
  hostingFee?: Association["hostingFee"]
}
export const CommissionTotalsDisplay: React.FC<CommissionTotalsDisplayProps> = (props) => {
  const { totals, hostingFee } = props
  const t = useTranslations()
  const format = useFormatter()

  const skeleton = <Skeleton className="h-7 w-24" />

  return (
    <dl className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      <CommissionTotal label={t("Payment.paymentsCount")}>
        {totals == null ? skeleton : format.number(totals.paymentsCount)}
      </CommissionTotal>
      <CommissionTotal label={t("Payment.paymentsTotal")}>
        {totals == null ? skeleton : <PriceDisplay price={totals.paymentsTotal} />}
      </CommissionTotal>
      <CommissionTotal label={t("Payment.commissions")}>
        {totals == null ? skeleton : <PriceDisplay price={totals.commissions} />}
      </CommissionTotal>
      <CommissionTotal
        label={t("Payment.hostingFeeDue")}
        details={
          hostingFee == null ? undefined : (
            <>
              {t("Association.hostingFee.label")} <PriceDisplay price={hostingFee} />
            </>
          )
        }
      >
        {totals == null ? skeleton : <PriceDisplay price={totals.hostingFeeDue} />}
      </CommissionTotal>
    </dl>
  )
}
