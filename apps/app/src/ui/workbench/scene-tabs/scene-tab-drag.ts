import { Disposable, Emitter, type Event, type IDisposable } from "@motive/core";
import { listen } from "@motive/ui";

interface TabMove {
  from: number
  to: number
}

interface Drag {
  source: HTMLElement
  pointerId: number
  x: number
  y: number
}

interface ISceneTabDrag extends IDisposable {
  cancel(): void
  onDidMove: Event<TabMove>
}

export class SceneTabDrag extends Disposable implements ISceneTabDrag {
  private readonly _onDidMove = this._register(new Emitter<TabMove>());
  private _drag?: Drag;
  private _marker?: HTMLElement;
  private _scroll?: number;

  public constructor(private readonly _list: HTMLElement) {
    super();

    // Pointer Tracking

    this._register(listen(_list, "pointerdown", (event) => this._start(event)));
    this._register(listen(window, "pointermove", (event) => this._move(event)));
    this._register(listen(window, "pointerup", (event) => this._finish(event)));

    // Cancellation

    const cancel = (event: PointerEvent) => {
      if(event.pointerId === this._drag?.pointerId) this.cancel();
    };
    this._register(listen(_list, "lostpointercapture", (event) => {
      // Touch transfers implicit capture from the label to the list.
      if(event.target === _list) cancel(event);
    }));
    this._register(listen(window, "pointercancel", cancel));
    this._register(listen(window, "blur", () => this.cancel()));
    this._register(listen(window, "keydown", (event) => {
      if(!this._drag || event.key !== "Escape") return;
      event.preventDefault();
      this.cancel();
    }));
    this._register({ dispose: () => this.cancel() });
  }

  public get onDidMove() {
    return this._onDidMove.event;
  }

  private _start(event: PointerEvent) {
    if(this._drag || event.button !== 0) return;
    if(this._list.childElementCount < 2) return;
    const label = (event.target as Element).closest('[role="tab"]');
    if(!label) return;

    this._drag = {
      source: label.parentElement,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY
    };
  }

  private _move(event: PointerEvent) {
    const drag = this._drag;
    if(!drag || drag.pointerId !== event.pointerId) return;
    const { clientX, clientY } = event;
    if(!this._list.hasPointerCapture(event.pointerId)) {
      if(Math.hypot(clientX - drag.x, clientY - drag.y) < 5) return;
      this._list.setPointerCapture(event.pointerId);
      drag.source.classList.add("is-dragging");
    }
    this._preview(clientX, clientY);
  }

  private _finish(event: PointerEvent) {
    if(event.pointerId !== this._drag?.pointerId) return;
    const { clientX, clientY } = event;
    const captured = this._list.hasPointerCapture(event.pointerId);
    const inside = captured && this._bounds(clientX, clientY);
    const drop = inside ? this._target(clientX) : null;
    this.cancel();
    if(drop) this._onDidMove.fire(drop);
  }

  private _bounds(x: number, y: number) {
    const rect = this._list.getBoundingClientRect();
    if(x < rect.left || x > rect.right) return null;
    if(y < rect.top || y > rect.bottom) return null;
    return rect;
  }

  private _target(x: number): TabMove | null {
    const tabs = Array.from(this._list.children);
    const from = tabs.indexOf(this._drag.source);
    const before = tabs.findIndex((tab) => {
      const bounds = tab.getBoundingClientRect();
      return x < bounds.left + bounds.width / 2;
    });
    const index = before < 0 ? tabs.length : before;
    const to = index > from ? index - 1 : index;
    return from === to ? null : { from, to };
  }

  private _preview(x: number, y: number) {

    // Insertion Marker

    this._clearPreview();
    const bounds = this._bounds(x, y);
    if(!bounds) return;

    const target = this._target(x);
    if(target) {
      this._marker = this._list.children[target.to] as HTMLElement;
      this._marker.dataset.drop = target.from < target.to ? "after" : "before";
    }

    // Edge Scrolling

    const previous = this._list.scrollLeft;
    if(x < bounds.left + 20) {
      this._list.scrollLeft -= 8;
    } else if(x > bounds.right - 20) {
      this._list.scrollLeft += 8;
    }
    if(this._list.scrollLeft !== previous) {
      this._scroll = requestAnimationFrame(() => this._preview(x, y));
    }
  }

  private _clearPreview() {
    if(this._scroll !== undefined) cancelAnimationFrame(this._scroll);
    if(this._marker) delete this._marker.dataset.drop;
    this._scroll = undefined;
    this._marker = undefined;
  }

  public cancel() {
    const drag = this._drag;
    if(!drag) return;
    this._drag = undefined;
    this._clearPreview();
    drag.source.classList.remove("is-dragging");
    if(this._list.hasPointerCapture(drag.pointerId)) {
      this._list.releasePointerCapture(drag.pointerId);
    }
  }
}
