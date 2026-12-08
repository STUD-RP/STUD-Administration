import type { UserEventObject } from "storybook/test"

export interface ClickDropdownMenuSubItemInput {
  userEvent: Pick<UserEventObject, "pointer">
  item: HTMLElement
}

export const clickDropdownMenuSubItem = async (
  input: ClickDropdownMenuSubItemInput,
): Promise<void> => {
  const { userEvent, item } = input
  const { left, top, width, height } = item.getBoundingClientRect()
  const pointerOverItem = {
    target: item,
    coords: { clientX: left + width / 2, clientY: top + height / 2 },
  }
  await userEvent.pointer([pointerOverItem, { ...pointerOverItem, keys: "[MouseLeft]" }])
}
