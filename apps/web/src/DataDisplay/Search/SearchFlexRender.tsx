import type { Cell, CellData, Header, RowData, TableFeatures } from "@tanstack/react-table"

type SearchTemplate<Context extends object> = string | ((context: Context) => React.ReactNode)

const renderTemplate = <Context extends object>(
  template: SearchTemplate<Context> | undefined,
  context: Context,
): React.ReactNode => {
  if (typeof template === "function") {
    return template(context)
  }
  return template
}

export type SearchFlexRenderProps<
  Features extends TableFeatures,
  Item extends RowData,
  Value extends CellData = CellData,
> = { cell: Cell<Features, Item, Value> } | { header: Header<Features, Item, Value> }

export const SearchFlexRender = <
  Features extends TableFeatures,
  Item extends RowData,
  Value extends CellData = CellData,
>(
  props: SearchFlexRenderProps<Features, Item, Value>,
): React.ReactNode => {
  if ("cell" in props) {
    return renderTemplate(props.cell.column.columnDef.cell, props.cell.getContext())
  }
  return renderTemplate(props.header.column.columnDef.header, props.header.getContext())
}
