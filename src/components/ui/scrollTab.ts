/** Scrolls a horizontally scrolling tab row (never the page) until `tab` is fully visible. */
export function revealTab(tab: HTMLElement | null | undefined) {
  const list = tab?.parentElement
  if (!tab || !list || list.scrollWidth <= list.clientWidth) return
  const box = list.getBoundingClientRect()
  const own = tab.getBoundingClientRect()
  if (own.left < box.left) list.scrollLeft -= box.left - own.left
  else if (own.right > box.right) list.scrollLeft += own.right - box.right
}
