import { TICKET_STATUSES } from "@repo/models/Ticket"
import { expect } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import { TicketStatusBadge } from "./TicketStatusBadge.tsx"

const meta = preview.meta({
  title: "Ticket/TicketStatusBadge",
  component: TicketStatusBadge,
  args: { status: "open" },
  render: () => {
    return (
      <div className="flex flex-wrap gap-2">
        {TICKET_STATUSES.map((status) => {
          return <TicketStatusBadge key={status} status={status} />
        })}
      </div>
    )
  },
})
export default meta

export const Statuses = meta.story({})

Statuses.test("should name each status", async ({ canvas }) => {
  // Arrange - Given
  const labels = ["Ouvert", "En cours", "En attente de l'association", "Résolu"]

  // Act - When
  const output = await Promise.all(
    labels.map(async (label) => {
      return await canvas.findByText(label)
    }),
  )

  // Assert - Then
  for (const badge of output) {
    await expect(badge).toBeVisible()
  }
})
