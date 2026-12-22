import type { AccountingSummary } from "@repo/models/AccountingEntry"
import type { CalendarDayRange } from "@repo/models/Entity"
import type { CommissionSummary, CommissionSummaryInput } from "@repo/models/Payment"
import { getMonthYearDate } from "@repo/utils/date"
import { BookOpenText, HandCoins } from "lucide-react"
import { useFormatter, useTranslations } from "use-intl"
import { classNames } from "../../../../configuration.ts"
import { DateDisplay } from "../../../../DataDisplay/DateDisplay/DateDisplay.tsx"
import { CommissionTotalsDisplay } from "../../../../DataDisplay/Payment/CommissionTotalsDisplay/CommissionTotalsDisplay.tsx"
import { DataEmpty } from "../../../../Design/DataEmpty/DataEmpty.tsx"
import { DataError } from "../../../../Design/DataError/DataError.tsx"
import { FormDatePickerRange } from "../../../../Design/Form/FormDatePicker.tsx"
import { FormSectionCard } from "../../../../Design/Form/FormSectionCard.tsx"
import type { FormYearStepperProps } from "../../../../Design/Form/FormYearStepper.tsx"
import { FormYearStepper } from "../../../../Design/Form/FormYearStepper.tsx"
import { Spinner } from "../../../../Design/Spinner/Spinner.tsx"
import type { TableCellProps } from "../../../../Design/Table/Table.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../../Design/Table/Table.tsx"
import { PriceDisplay } from "../../../../i18n/PriceDisplay/PriceDisplay.tsx"

const SummaryNumberCell: React.FC<TableCellProps> = (props) => {
  const { className, ...rest } = props

  return <TableCell className={classNames("text-right tabular-nums", className)} {...rest} />
}

interface SummaryTableProps extends React.PropsWithChildren {
  label: string

  /** The first column names the row, and the others hold numbers. */
  columnLabels: string[]
}
const SummaryTable: React.FC<SummaryTableProps> = (props) => {
  const { label, columnLabels, children } = props

  return (
    <div className="overflow-x-auto rounded-md border border-border-default">
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            {columnLabels.map((columnLabel, index) => {
              return (
                <TableHead key={columnLabel} className={classNames({ "text-right": index > 0 })}>
                  {columnLabel}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  )
}

const SummaryLoading: React.FC = () => {
  return (
    <div className="flex justify-center py-8">
      <Spinner />
    </div>
  )
}

export interface AssociationSummaryUIProps {
  year: CommissionSummaryInput["year"]
  yearMaximum: FormYearStepperProps["yearMaximum"]
  onYearChange: FormYearStepperProps["onYearChange"]

  /** `undefined` until it is loaded. */
  commissionSummary: CommissionSummary | undefined
  isCommissionSummaryError: boolean

  accountingRange: CalendarDayRange
  onAccountingRangeChange: (accountingRange: CalendarDayRange) => void

  /** `undefined` until it is loaded. */
  accountingSummary: AccountingSummary | undefined
  isAccountingSummaryError: boolean
}

export const AssociationSummaryUI: React.FC<AssociationSummaryUIProps> = (props) => {
  const {
    year,
    yearMaximum,
    onYearChange,
    commissionSummary,
    isCommissionSummaryError,
    accountingRange,
    onAccountingRangeChange,
    accountingSummary,
    isAccountingSummaryError,
  } = props
  const t = useTranslations()
  const format = useFormatter()

  const getMonthsContent = (): React.ReactNode => {
    if (commissionSummary == null) {
      return <SummaryLoading />
    }
    if (commissionSummary.byMonth.length <= 0) {
      return <DataEmpty small title={t("Payment.empty")} />
    }
    return (
      <SummaryTable
        label={t("Payment.byMonth")}
        columnLabels={[
          t("Payment.month"),
          t("Payment.paymentsCount"),
          t("Payment.paymentsTotal"),
          t("Payment.commissions"),
        ]}
      >
        {commissionSummary.byMonth.map(({ month, paymentsCount, paymentsTotal, commissions }) => {
          return (
            <TableRow key={month}>
              <TableCell>
                <DateDisplay value={getMonthYearDate({ year, month })} variant="month" />
              </TableCell>
              <SummaryNumberCell>{format.number(paymentsCount)}</SummaryNumberCell>
              <SummaryNumberCell>
                <PriceDisplay price={paymentsTotal} />
              </SummaryNumberCell>
              <SummaryNumberCell>
                <PriceDisplay price={commissions} />
              </SummaryNumberCell>
            </TableRow>
          )
        })}
      </SummaryTable>
    )
  }

  const getJournalsContent = (): React.ReactNode => {
    if (isAccountingSummaryError) {
      return <DataError small />
    }
    if (accountingSummary == null) {
      return <SummaryLoading />
    }
    if (accountingSummary.byJournal.length <= 0) {
      return <DataEmpty small title={t("AccountingEntry.empty")} />
    }
    return (
      <SummaryTable
        label={t("AccountingEntry.byJournal")}
        columnLabels={[
          t("AccountingEntry.journal.label"),
          t("AccountingEntry.entriesCount"),
          t("AccountingEntry.totalDebit"),
        ]}
      >
        {accountingSummary.byJournal.map(({ journal, entriesCount, totalDebit }) => {
          return (
            <TableRow key={journal}>
              <TableCell>{t(`AccountingEntry.journal.values.${journal}`)}</TableCell>
              <SummaryNumberCell>{format.number(entriesCount)}</SummaryNumberCell>
              <SummaryNumberCell>
                <PriceDisplay price={totalDebit} />
              </SummaryNumberCell>
            </TableRow>
          )
        })}
      </SummaryTable>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <FormSectionCard title={t("Payment.commissions")} icon={<HandCoins size={20} />}>
        <div className="flex">
          <FormYearStepper year={year} yearMaximum={yearMaximum} onYearChange={onYearChange} />
        </div>
        {isCommissionSummaryError ? (
          <DataError small />
        ) : (
          <>
            <CommissionTotalsDisplay
              totals={commissionSummary}
              hostingFee={commissionSummary?.hostingFee}
            />
            {getMonthsContent()}
          </>
        )}
      </FormSectionCard>

      <FormSectionCard title={t("AccountingEntry.labelPlural")} icon={<BookOpenText size={20} />}>
        <div className="flex items-center gap-2">
          <FormDatePickerRange
            value={accountingRange}
            onChange={async (nextAccountingRange) => {
              onAccountingRangeChange(nextAccountingRange)
            }}
          />
        </div>
        {getJournalsContent()}
      </FormSectionCard>
    </div>
  )
}
