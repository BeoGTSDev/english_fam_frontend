/** As the ref of what replaces the pressed button, so a keyboard goes on there. */
export const takeFocus = (element: HTMLElement | null) =>
  element?.focus({ preventScroll: true })
