import type { PanelSource, PanelTarget } from "./panel-move";

import { Disposable, type IDisposable } from "@motive/core";
import { createElement, listen } from "@motive/ui";
import { $ } from "@/common/i18n";

import { panelIds } from "./layout";

interface Drag {
  source: PanelSource
  pointerId: number
  x: number
  y: number
}

type DropHandler = (source: PanelSource, target: PanelTarget) => void;

interface IPanelDrag extends IDisposable {
  cancel(): void
}

export class PanelDrag extends Disposable implements IPanelDrag {
  private readonly _label: HTMLDivElement;
  private readonly _marker: HTMLDivElement;
  private _drag?: Drag;

  public constructor(private readonly _root: HTMLElement, drop: DropHandler) {
    super();

    // Drag Feedback

    this._label = createElement("div", _root);
    this._label.className = "wb-drag-label";
    this._label.setAttribute("aria-hidden", "true");
    this._marker = createElement("div", _root);
    this._marker.className = "wb-drop-marker";
    this.cancel();

    // Pointer Tracking

    this._register(listen(_root, "pointerdown", (event) => this._start(event)));
    this._register(listen(window, "pointermove", (event) => this._move(event)));
    this._register(listen(window, "pointerup", (event) => this._finish(event, drop)));

    // Cancellation

    this._register(listen(window, "pointercancel", (event) => {
      if(event.pointerId === this._drag?.pointerId) this.cancel();
    }));
    this._register(listen(_root, "lostpointercapture", (event) => {
      if(event.target === _root && event.pointerId === this._drag?.pointerId) this.cancel();
    }));
    this._register(listen(window, "blur", () => this.cancel()));
    this._register(listen(window, "keydown", (event) => {
      if(!this._drag || event.key !== "Escape") return;
      event.preventDefault();
      this.cancel();
    }));
    this._register({
      dispose: () => {
        this.cancel();
        this._marker.remove();
        this._label.remove();
      }
    });
  }

  private _start(event: PointerEvent) {
    if(this._drag || event.button !== 0) return;
    const target = event.target as Element;
    if(target.closest(".button")) return;

    const handle = target.closest<HTMLElement>(".wb-panel > h2, .wb-activity .tab");
    if(!handle) return;
    const panel = handle.closest<HTMLElement>("[data-panel]");
    const id = panelIds.find((item) => item === panel?.dataset.panel);
    if(!id) return;

    this._drag = {
      source: { id, tab: handle.classList.contains("tab") },
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY
    };
  }

  private _move(event: PointerEvent) {
    const drag = this._drag;
    if(!drag || event.pointerId !== drag.pointerId) return;
    const { clientX, clientY } = event;
    if(this._label.hidden) {
      // Leave ordinary tab clicks alone until the pointer moves deliberately.
      if(Math.hypot(clientX - drag.x, clientY - drag.y) < 5) return;
      this._root.setPointerCapture(event.pointerId);
      this._root.classList.add("wb-dragging");
      this._label.textContent = $("workbench."+ drag.source.id);
      this._label.hidden = false;
    }

    this._label.style.transform = `translate(${clientX + 12}px, ${clientY + 12}px)`;
    this._marker.hidden = !this._target(event);
  }

  private _finish(event: PointerEvent, drop: DropHandler) {
    if(!this._drag || event.pointerId !== this._drag.pointerId) return;

    const { source } = this._drag;
    const target = this._label.hidden ? null : this._target(event);
    this.cancel();
    if(target) drop(source, target);
  }

  private _target({ clientX, clientY }: PointerEvent): PanelTarget | null {
    const hit = document.elementFromPoint(clientX, clientY);
    if(!hit || !this._root.contains(hit)) return null;

    // Sidebar Switches

    const button = hit.closest<HTMLElement>(".wb-actions [data-sidebar]");
    if(button) {
      const rect = button.getBoundingClientRect();
      this._mark(rect.left, rect.top, rect.width, rect.height);
      const side = button.dataset.sidebar === "left" ? "left" : "right";
      return { side, tab: true };
    }

    // Tabs and Panel Stacks

    const activity = hit.closest<HTMLElement>(".wb-activity");
    if(activity) return this._tabTarget(activity, clientX);

    const sidebar = hit.closest<HTMLElement>(".wb-primary, .wb-secondary");
    return sidebar ? this._stackTarget(sidebar, clientY) : null;
  }

  private _stackTarget(sidebar: HTMLElement, y: number): PanelTarget | null {
    const side = sidebar.classList.contains("wb-primary") ? "left" : "right";
    const stack = sidebar.querySelector<HTMLElement>(".wb-stack:not([hidden])");
    const panels = stack?.querySelectorAll<HTMLElement>(".wb-panel");
    if(!panels?.length) {
      const empty = sidebar.querySelector(".wb-drop-empty");
      const rect = empty.getBoundingClientRect();
      this._mark(rect.left, rect.top, rect.width, rect.height);
      return { side, index: 0 };
    }

    // Keep both ends reachable when a short sidebar scrolls.
    const bounds = stack.getBoundingClientRect();
    const atStart = y <= bounds.top + 8;
    const atEnd = y >= bounds.bottom - 8;

    for(const [index, panel] of panels.entries()) {
      const rect = panel.getBoundingClientRect();
      if(y > rect.bottom && index < panels.length - 1) continue;

      // Split only the visible part of a partially scrolled panel.
      const top = Math.max(bounds.top, rect.top);
      const bottom = Math.min(bounds.bottom, rect.bottom);
      if(bottom <= top) continue;

      const height = (bottom - top) / 2;
      const after = atEnd || (!atStart && y >= top + height);
      this._mark(rect.left, after ? top + height : top, rect.width, height);

      if(atStart) return { side, index: 0 };
      if(atEnd) return { side, index: panels.length };
      return { side, index: after ? index + 1 : index };
    }
    return null;
  }

  private _tabTarget(activity: HTMLElement, x: number): PanelTarget {
    const side = activity.closest(".wb-primary") ? "left" : "right";
    const bar = activity.querySelector(".tabs").getBoundingClientRect();
    const tabs = activity.querySelectorAll(".tab");
    for(const [index, tab] of tabs.entries()) {
      const rect = tab.getBoundingClientRect();
      if(x < rect.left + rect.width / 2) {
        this._mark(rect.left, bar.top, rect.width, bar.height);
        return { side, tab: true, index };
      }
    }
    const width = tabs[0]?.getBoundingClientRect().width ?? bar.height;
    const end = activity.querySelector(".button").getBoundingClientRect().left;
    this._mark(Math.min(bar.right, end - width), bar.top, width, bar.height);
    return { side, tab: true, index: tabs.length };
  }

  private _mark(x: number, y: number, width: number, height: number) {
    const { style } = this._marker;
    style.left = x + "px";
    style.top = y + "px";
    style.width = width + "px";
    style.height = height + "px";
  }

  public cancel() {
    const drag = this._drag;
    this._drag = undefined;
    if(drag && this._root.hasPointerCapture(drag.pointerId)) {
      this._root.releasePointerCapture(drag.pointerId);
    }
    this._label.hidden = true;
    this._marker.hidden = true;
    this._root.classList.remove("wb-dragging");
  }
}
