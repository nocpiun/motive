import { type ContextMenuItemInfo, contextMenuProvider } from "@motive/ui";

/** Keep menus next to their button, including buttons on the right sidebar. */
export function openMenu(button: HTMLElement, items: ContextMenuItemInfo[]) {
  const rect = button.getBoundingClientRect();
  const anchor = { x: rect.left, y: rect.bottom };
  contextMenuProvider.clearContextMenus();
  const menu = contextMenuProvider.createContextMenu(items, anchor, "bottom-right");

  // A template list can be taller than the available space on either side.
  menu.element.classList.add("wb-popup");
  const below = window.innerHeight - rect.bottom;
  const above = menu.element.offsetHeight > below && rect.top > below;
  const available = above ? rect.top : below;
  menu.element.style.maxHeight = available + "px";

  const width = menu.element.offsetWidth;
  const left = rect.left + width > window.innerWidth;
  if(left) anchor.x = Math.max(rect.right - width, 0) + menu.width;
  if(above) anchor.y = rect.top;

  for(const item of menu.element.querySelectorAll("button")) {
    if(item.scrollWidth > item.clientWidth) item.title = item.textContent;
  }
  menu.setPosition(`${above ? "top" : "bottom"}-${left ? "left" : "right"}`);
}
