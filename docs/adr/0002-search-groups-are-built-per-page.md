# Search groups are built per page

When a search is grouped by a column, the server only orders the rows by that column, and the browser splits the current page into groups. A group can therefore continue on the next page, and the count in a group header is the count on that page. We keep it this way because grouping then costs no extra query, and pagination works the same with or without grouping.

## Considered Options

- Totals per group across all pages. Dropped, because they need a second query per search and a pagination model that pages groups instead of rows.
