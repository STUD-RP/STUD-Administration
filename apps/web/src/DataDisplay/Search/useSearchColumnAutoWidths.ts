import { noop } from "@repo/utils/function"
import type { ColumnSizingState } from "@tanstack/react-table"
import { useLayoutEffect, useState } from "react"
import { flushSync } from "react-dom"
import type { SearchColumnId } from "./Search.ts"
import { getSearchColumnAutoWidth } from "./Search.ts"

interface SearchColumnNaturalWidths {
  headerWidth: number
  cellWidths: number[]
}

interface SearchColumnContent {
  columnId: SearchColumnId
  element: HTMLElement
  isHeader: boolean
  tableCellPadding: number
}

const getSearchColumnContents = (table: HTMLTableElement): SearchColumnContent[] => {
  return [...table.querySelectorAll<HTMLElement>("[data-search-column-id]")].flatMap(
    (element): SearchColumnContent[] => {
      const columnId = element.dataset["searchColumnId"]
      const tableCell = element.parentElement
      if (columnId == null || tableCell == null) {
        return []
      }
      return [
        {
          columnId,
          element,
          isHeader: tableCell.tagName === "TH",
          tableCellPadding: tableCell.clientWidth - element.clientWidth,
        },
      ]
    },
  )
}

const measureSearchColumnsNaturalWidths = (
  table: HTMLTableElement,
): Map<string, SearchColumnNaturalWidths> => {
  const contents = getSearchColumnContents(table)
  for (const content of contents) {
    content.element.style.width = "max-content"
  }

  const naturalWidthsByColumnId = new Map<string, SearchColumnNaturalWidths>()
  for (const content of contents) {
    const contentWidth = content.element.getBoundingClientRect().width
    if (contentWidth <= 0) {
      continue
    }
    const width = contentWidth + content.tableCellPadding

    let naturalWidths = naturalWidthsByColumnId.get(content.columnId)
    if (naturalWidths == null) {
      naturalWidths = { headerWidth: 0, cellWidths: [] }
      naturalWidthsByColumnId.set(content.columnId, naturalWidths)
    }
    if (content.isHeader) {
      naturalWidths.headerWidth = width
    } else {
      naturalWidths.cellWidths.push(width)
    }
  }

  for (const content of contents) {
    content.element.style.width = ""
  }
  return naturalWidthsByColumnId
}

const getSearchColumnAutoWidths = (table: HTMLTableElement): ColumnSizingState => {
  const columnAutoWidths: ColumnSizingState = {}
  for (const [columnId, naturalWidths] of measureSearchColumnsNaturalWidths(table)) {
    const autoWidth = getSearchColumnAutoWidth(naturalWidths)
    if (autoWidth != null) {
      columnAutoWidths[columnId] = autoWidth
    }
  }
  return columnAutoWidths
}

const getAreColumnWidthsEqual = (
  columnWidths1: ColumnSizingState,
  columnWidths2: ColumnSizingState,
): boolean => {
  const columnIds1 = Object.keys(columnWidths1)
  return (
    columnIds1.length === Object.keys(columnWidths2).length &&
    columnIds1.every((columnId) => {
      return columnWidths1[columnId] === columnWidths2[columnId]
    })
  )
}

export const useSearchColumnAutoWidths = (
  tableReference: React.RefObject<HTMLTableElement | null>,
): ColumnSizingState => {
  const [columnAutoWidths, setColumnAutoWidths] = useState<ColumnSizingState>({})

  useLayoutEffect(() => {
    const table = tableReference.current
    if (table == null) {
      return noop
    }

    const updateColumnAutoWidths = (): void => {
      const nextColumnAutoWidths = getSearchColumnAutoWidths(table)
      setColumnAutoWidths((previousColumnAutoWidths) => {
        if (getAreColumnWidthsEqual(previousColumnAutoWidths, nextColumnAutoWidths)) {
          return previousColumnAutoWidths
        }
        return nextColumnAutoWidths
      })
    }

    updateColumnAutoWidths()
    let animationFrameId: number | null = null
    const observer = new MutationObserver(() => {
      if (animationFrameId != null) {
        return
      }
      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null
        flushSync(updateColumnAutoWidths)
      })
    })
    observer.observe(table, { childList: true, subtree: true, characterData: true })
    return () => {
      observer.disconnect()
      if (animationFrameId != null) {
        cancelAnimationFrame(animationFrameId)
      }
    }
  }, [tableReference])

  return columnAutoWidths
}
