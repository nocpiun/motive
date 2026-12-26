import { generateRandomID, type IDisposable } from "@motive/core";

import { hoverProvider } from "../hover-widget/hover-provider";
import { type Anchor, Provider, registerProvider } from "../provider";
import { type ComponentLike, listen } from "../ui";

import { ContextMenu, type ContextMenuItemInfo, type ContextMenuPosition } from "./context-menu";

export interface IContextMenuProvider extends IDisposable {
  /**
   * Create a context menu and display it
   *
   * @param items Items of the context menu
   * @param anchor The anchor point of the context menu
   * @param position The position of the context menu
   */
  createContextMenu(
    items: ContextMenuItemInfo[],
    anchor: Anchor,
    position: ContextMenuPosition
  ): ContextMenu
  /**
   * Register a new context menu to an element or a component
   *
   * @param target The element that registers the context menu
   * @param items Items of the context menu
   */
  registerContextMenu(target: ComponentLike, items: ContextMenuItemInfo[]): IDisposable
  /**
   * Clear and dispose all context menus
   */
  clearContextMenus(): void
}

class ContextMenuProvider extends Provider<ContextMenu> implements IContextMenuProvider {

  public constructor() {
    super("context-menu-provider");
  }

  public createContextMenu(
    items: ContextMenuItemInfo[],
    anchor: Anchor,
    position: ContextMenuPosition
  ) {
    // A focused button's tooltip would otherwise consume Escape before the menu.
    hoverProvider.clearHoverWidgets();

    const id = `context-menu.${generateRandomID()}`;
    const menu = new ContextMenu(this._providerElement, {
      items,
      anchor,
      position,
      id
    });

    this._registerComponent(id, menu);
    return menu;
  }

  public registerContextMenu(target: ComponentLike, items: ContextMenuItemInfo[]): IDisposable {
    if(items.length === 0) throw new Error("The context menu must have at least one item.");

    const element = target instanceof Element ? target : target.element;
    let menuId: string | null = null;
    const listener = listen(element, "contextmenu", (e) => {
      if(element.matches(":disabled")) return;
      e.preventDefault();
      e.stopPropagation();

      this.clearContextMenus();

      const anchor = { x: e.clientX, y: e.clientY };
      const menu = this.createContextMenu(items, anchor, "top-right");
      menuId = menu.id;

      const vertical = anchor.y < menu.height ? "bottom" : "top";
      const horizontal = anchor.x + menu.width > window.innerWidth ? "left" : "right";
      menu.setPosition(`${vertical}-${horizontal}`);
    });
    return {
      dispose: () => {
        listener.dispose();
        if(menuId && this._components.has(menuId)) this._removeComponent(menuId);
        menuId = null;
      }
    };
  }

  public clearContextMenus() {
    this._clearComponents();
  }
}

export const contextMenuProvider = registerProvider(ContextMenuProvider);
