import { preview } from "../../../.storybook/preview.tsx"
import {
  Table as TableComponent,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./Table.tsx"

const meta = preview.meta({
  title: "Design/Table",
})
export default meta

const invoices = [
  { invoice: "INV001", status: "Paid", method: "Credit Card", amount: "250.00" },
  { invoice: "INV002", status: "Pending", method: "PayPal", amount: "150.00" },
  { invoice: "INV003", status: "Unpaid", method: "Bank Transfer", amount: "350.00" },
  { invoice: "INV004", status: "Paid", method: "Credit Card", amount: "450.00" },
  { invoice: "INV005", status: "Paid", method: "PayPal", amount: "550.00" },
]

export const Table = meta.story({
  render: () => {
    return (
      <TableComponent>
        <TableCaption>A list of recent invoices.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Method</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => {
            return (
              <TableRow key={invoice.invoice}>
                <TableCell className="font-medium">{invoice.invoice}</TableCell>
                <TableCell>{invoice.status}</TableCell>
                <TableCell>{invoice.method}</TableCell>
                <TableCell className="text-right">{invoice.amount}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3}>Total</TableCell>
            <TableCell className="text-right">1,750.00</TableCell>
          </TableRow>
        </TableFooter>
      </TableComponent>
    )
  },
})
