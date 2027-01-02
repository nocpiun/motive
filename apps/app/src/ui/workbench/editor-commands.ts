import type { Point } from "@motive/physics";
import type { Scene } from "@/simulator/scene/scene";
import type { IDocumentActions } from "./document-actions";

import {
  Camera,
  Check,
  Clipboard,
  Copy,
  Focus,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  StepForward,
  Trash2,
  ZoomIn,
  ZoomOut
} from "lucide";

import { Disposable, Emitter, type Event, type IDisposable } from "@motive/core";
import { type ContextMenuItemInfo, contextMenuProvider, listen } from "@motive/ui";
import { $ } from "@/common/i18n";
import { modalProvider } from "@/ui/modal/modal-provider";

import { panelIds, type PanelId } from "./layout";
import { openMenu } from "./menu";

type ViewAction = "fit" | "in" | "out";

export interface IEditorCommands extends IDisposable {
  menu(name: string, button: HTMLElement): void
  contextMenu(event: MouseEvent, point: Point, target?: Point): void
  fit(): void

  onViewAction: Event<ViewAction>
  onRevealPanel: Event<PanelId>
}

/** The menu and shortcut paths share selection, clipboard and playback guards. */
export class EditorCommands extends Disposable implements IEditorCommands {
  private readonly _onViewAction = this._register(new Emitter<ViewAction>());
  private readonly _onRevealPanel = this._register(new Emitter<PanelId>());

  public constructor(private readonly _documents: IDocumentActions) {
    super();
    this._register(listen(window, "keydown", (event) => this._keyDown(event)));
    this._register({ dispose: () => contextMenuProvider.clearContextMenus() });
  }

  public get onViewAction() {
    return this._onViewAction.event;
  }

  public get onRevealPanel() {
    return this._onRevealPanel.event;
  }

  private _keyDown(event: KeyboardEvent) {
    if(event.defaultPrevented || event.isComposing) return;
    if(event.altKey || event.shiftKey) return;
    const { scenes } = this._documents;
    const { active } = scenes;
    const modifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if(modifier && key === "s") {
      event.preventDefault();
      if(!active || modalProvider.getCurrentModal()) return;
      if(event.target instanceof HTMLInputElement) event.target.blur();
      this._documents.save(active);
      return;
    }

    if(!active || modalProvider.getCurrentModal()) return;
    if(document.querySelector(".context-menu")) return;
    if(
      event.target instanceof HTMLElement
      && (event.target.isContentEditable || event.target.closest("input, textarea, select"))
    ) return;

    const { selected } = active;
    if(modifier && key === "c" && selected) {
      event.preventDefault();
      scenes.copy();
    } else if(modifier && key === "v" && scenes.canPaste) {
      event.preventDefault();
      scenes.paste();
    } else if(!modifier && key === "delete" && selected) {
      event.preventDefault();
      active.remove(selected);
    } else if(!modifier && key === "escape") {
      active.select(null);
    }
  }

  public menu(name: string, button: HTMLElement) {
    const { active } = this._documents.scenes;
    if(name === "help") {
      modalProvider.open("about");
    } else if(name === "view") {
      openMenu(button, this._viewMenu(active));
    } else if(name === "edit") {
      openMenu(button, this._editMenu(active));
    } else if(name === "experiment" && active && !active.template) {
      openMenu(button, this._experimentMenu(active));
    }
  }

  public contextMenu(event: MouseEvent, point: Point, target = point) {
    const { active, tool } = this._documents.scenes;
    if(!active || active.readOnly) return;
    const obj = active.hitTest(point);
    if(obj && tool !== "select") return;
    if(obj) active.select(obj);

    const items = this._editMenu(active, target);
    if(!obj && !active.template) {
      items.push({
        text: $("canvas.ctx.refresh"),
        icon: RotateCcw,
        action: () => active.reset()
      });
    }
    contextMenuProvider.clearContextMenus();
    const anchor = { x: event.clientX, y: event.clientY };
    const menu = contextMenuProvider.createContextMenu(items, anchor, "bottom-right");
    const x = anchor.x + menu.width > window.innerWidth ? "left" : "right";
    const y = anchor.y + menu.height > window.innerHeight ? "top" : "bottom";
    menu.setPosition(`${y}-${x}`);
  }

  private _editMenu(scene: Scene | null, point?: Point): ContextMenuItemInfo[] {
    const { scenes } = this._documents;
    const obj = scene?.selected;
    return [
      {
        text: $("workbench.show-properties"),
        icon: SlidersHorizontal,
        action: () => this._onRevealPanel.fire("properties")
      },
      {
        text: $("workbench.copy") + "  Ctrl+C",
        icon: Copy,
        hidden: !obj,
        action: () => scenes.copy()
      },
      {
        text: $("workbench.paste") + "  Ctrl+V",
        icon: Clipboard,
        hidden: !scenes.canPaste,
        action: () => scenes.paste(point)
      },
      {
        text: $("workbench.delete") + "  Delete",
        icon: Trash2,
        hidden: !obj,
        action: () => scene.remove(obj)
      }
    ];
  }

  public fit() {
    this._onViewAction.fire("fit");
  }

  private _viewMenu(scene: Scene | null): ContextMenuItemInfo[] {
    const items: ContextMenuItemInfo[] = [];
    if(scene) {
      for(const key of ["grid", "rulers", "snap"] as const) {
        items.push({
          text: $("workbench."+ key),
          icon: scene.view[key] ? Check : undefined,
          action: () => scene.toggleView(key)
        });
      }
      items.push(
        { separator: true },
        {
          text: $("workbench.zoom-in"),
          icon: ZoomIn,
          action: () => this._onViewAction.fire("in")
        },
        {
          text: $("workbench.zoom-out"),
          icon: ZoomOut,
          action: () => this._onViewAction.fire("out")
        },
        {
          text: $("workbench.fit"),
          icon: Focus,
          action: () => this.fit()
        },
        { separator: true }
      );
    }

    for(const id of panelIds) {
      items.push({
        text: $("workbench."+ id),
        action: () => this._onRevealPanel.fire(id)
      });
    }
    return items;
  }

  private _experimentMenu(scene: Scene): ContextMenuItemInfo[] {
    const pause = scene.paused ? "unpause" : "pause";
    return [
      {
        text: $("panel.tooltip."+ pause),
        icon: scene.paused ? Play : Pause,
        action: () => {
          scene.paused = !scene.paused;
        }
      },
      {
        text: $("panel.tooltip.step"),
        icon: StepForward,
        hidden: !scene.paused,
        action: () => scene.step()
      },
      {
        text: $("workbench.new-snapshot"),
        icon: Camera,
        action: () => scene.createSnapshot()
      },
      {
        text: $("panel.tooltip.refresh"),
        icon: RotateCcw,
        action: () => scene.reset()
      }
    ];
  }
}
