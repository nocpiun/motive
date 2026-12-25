import { Emitter, type Event } from "@motive/core";

import { Component, type ComponentLike, type IComponent, listen } from "../ui";

import "./split-view.css";

type Side = "start" | "end";

export interface SplitPane {
  element: HTMLElement
  label: string
  size: number
  min: number
}

export interface SplitViewOptions {
  axis: "x" | "y"
  main: HTMLElement
  min: number
  start?: SplitPane
  end?: SplitPane
}

interface Pane extends SplitPane {
  side: Side
  handle: HTMLDivElement
  preferred: number
  current: number
  max: number
}

interface PaneResize {
  side: Side
  size: number
}

interface ResizeTarget {
  view: SplitView
  pane: Pane
}

interface ISplitView extends IComponent<HTMLDivElement> {
  setVisible(side: Side, visible: boolean): void
  setSize(side: Side, size: number): void
  setReversed(reversed: boolean): void

  onResize: Event<PaneResize>
}

const targets = new WeakMap<Element, ResizeTarget>();
let paneId = 0;

/** One flexible pane between up to two resizable panes. Sizes are in CSS pixels. */
export class SplitView extends Component<HTMLDivElement, SplitViewOptions> implements ISplitView {
  private readonly _panes: Pane[] = [];
  private readonly _onResize = this._register(new Emitter<PaneResize>());
  private _reversed = false;
  private _cancelDrag?: () => void;

  public constructor(target: ComponentLike, options: SplitViewOptions) {
    super(
      <div className={`split-view split-view-${options.axis}`}/> as HTMLDivElement,
      target,
      options
    );

    if(options.start) this._addPane("start", options.start);
    options.main.classList.add("split-main");
    this._element.append(options.main);
    if(options.end) this._addPane("end", options.end);
    this._layout();

    if(typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => this._layout());
      observer.observe(this._element);
      this._register({ dispose: () => observer.disconnect() });
    }
    this._register({ dispose: () => this._cancelDrag?.() });
  }

  /** Fired only on committed user changes, never on container resize. */
  public get onResize() {
    return this._onResize.event;
  }

  public setVisible(side: Side, visible: boolean) {
    const pane = this._panes.find((item) => item.side === side);
    if(!pane || pane.element.hidden === !visible) return;
    this._cancelDrag?.();

    pane.element.hidden = !visible;
    pane.handle.hidden = !visible;
    this._layout();
  }

  public setSize(side: Side, size: number) {
    const pane = this._panes.find((item) => item.side === side);
    if(!pane || !Number.isFinite(size)) return;
    pane.preferred = Math.max(pane.min, size);
    this._layout();
  }

  public setReversed(reversed: boolean) {
    this._cancelDrag?.();
    this._reversed = reversed;
    this._element.classList.toggle("split-reversed", reversed);
  }

  private _addPane(side: Side, options: SplitPane) {
    const { element, label, size } = options;
    if(!element.id) element.id = "split-pane-"+ ++paneId;

    const handle = (
      <div
        className="split-handle"
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-controls={element.id}
        aria-orientation={this._options.axis === "x" ? "vertical" : "horizontal"}
      />
    ) as HTMLDivElement;
    const pane = {
      ...options,
      side,
      handle,
      preferred: size,
      current: size,
      max: size
    };
    this._panes.push(pane);
    if(side === "start") {
      this._element.append(element, handle);
    } else {
      this._element.append(handle, element);
    }

    this._initHandle(pane);
  }

  private _initHandle(pane: Pane) {
    const { handle, size } = pane;
    const target = { view: this, pane };
    targets.set(handle, target);

    let partner: ResizeTarget | undefined;
    const updateJunction = (event?: PointerEvent) => {
      if(this._cancelDrag) return;
      const next = event && this._junctionAt(event);
      if(partner === next) return;
      partner?.pane.handle.classList.remove("is-junction");
      partner = next;
      handle.classList.toggle("is-junction", !!partner);
      partner?.pane.handle.classList.add("is-junction");
    };

    this._register(listen(handle, "pointerenter", updateJunction));
    this._register(listen(handle, "pointermove", updateJunction));
    this._register(listen(handle, "pointerleave", () => updateJunction()));
    this._register(listen(handle, "pointerdown", (event) => {
      updateJunction(event);
      this._drag(partner ? [target, partner] : [target], event, updateJunction);
    }));
    this._register(listen(handle, "dblclick", () => {
      this._commit(pane, size);
      if(partner) partner.view._commit(partner.pane, partner.pane.size);
    }));
    this._register({
      dispose: () => {
        targets.delete(handle);
        partner?.pane.handle.classList.remove("is-junction");
      }
    });

    this._register(listen(handle, "keydown", (event) => {
      this._resizeByKey(pane, event);
    }));
  }

  private _resizeByKey(pane: Pane, event: KeyboardEvent) {
    if(this._cancelDrag) return;

    const horizontal = this._options.axis === "x";
    const backward = horizontal ? "ArrowLeft" : "ArrowUp";
    const forward = horizontal ? "ArrowRight" : "ArrowDown";
    if(event.key !== backward && event.key !== forward) return;

    event.preventDefault();
    const step = (event.shiftKey ? 32 : 8) * this._sign(pane);
    const delta = event.key === backward ? -step : step;
    this._commit(pane, this._clamp(pane, pane.current + delta));
  }

  // Use the actual overlapping hit areas so hidden or detached panes cannot form a junction.
  private _junctionAt({ clientX, clientY }: PointerEvent) {
    for(const element of document.elementsFromPoint?.(clientX, clientY) ?? []) {
      const target = targets.get(element);
      if(!target || target.view._options.axis === this._options.axis) continue;
      if(
        this._element.contains(element)
        || target.view.element.contains(this._element)
      ) return target;
    }
  }

  private _sign(pane: Pane) {
    return (pane.side === "start") !== this._reversed ? 1 : -1;
  }

  private _clamp(pane: Pane, value: number) {
    return Math.min(pane.max, Math.max(Math.min(pane.min, pane.max), Math.round(value)));
  }

  private _layout() {
    const panes = this._panes.filter((pane) => !pane.element.hidden);
    const length = (
      this._options.axis === "x"
      ? this._element.clientWidth
      : this._element.clientHeight
    );

    // Reserve one pixel per handle. Never overwrite preferences when space is limited.
    const space = Math.max(0, length - panes.length);
    const minimum = panes.reduce((sum, pane) => sum + pane.min, 0);
    let extra = Math.max(0, space - minimum - this._options.min);

    for(const pane of panes) {
      const growth = Math.min(extra, Math.max(0, pane.preferred - pane.min));
      pane.current = (
        minimum > space
        ? Math.floor(space * pane.min / minimum)
        : pane.min + growth
      );
      extra -= growth;
    }

    for(const pane of panes) {
      pane.max = pane.current + extra;
      pane.element.style.flexBasis = pane.current + "px";
      pane.handle.setAttribute("aria-valuemin", String(Math.min(pane.min, pane.current)));
      pane.handle.setAttribute("aria-valuemax", String(pane.max));
      pane.handle.setAttribute("aria-valuenow", String(pane.current));
    }
  }

  private _commit(pane: Pane, size: number) {
    pane.preferred = size;
    this._layout();
    this._onResize.fire({ side: pane.side, size });
  }

  private _drag(
    axes: ResizeTarget[],
    down: PointerEvent,
    updateJunction: (event?: PointerEvent) => void
  ) {
    if(down.button !== 0 || axes.some(({ view }) => view._cancelDrag)) return;
    down.preventDefault();
    const { handle } = axes[0].pane;

    const moves = axes.map(({ view, pane }) => {
      const { preferred, current } = pane;
      const coordinate = view._options.axis === "x" ? "clientX" : "clientY";
      const position = (event: PointerEvent) => {
        const delta = (event[coordinate] - down[coordinate]) * view._sign(pane);
        return delta === 0 ? preferred : view._clamp(pane, current + delta);
      };
      return { view, pane, position, preferred };
    });

    const move = (event: PointerEvent) => {
      for(const { view, pane, position } of moves) {
        view.setSize(pane.side, position(event));
      }
    };

    const finish = (event?: PointerEvent) => {
      for(const { view, pane, position, preferred } of moves) {
        view._cancelDrag = undefined;
        pane.handle.classList.remove("is-dragging");
        if(event) {
          view._commit(pane, position(event));
        } else {
          view.setSize(pane.side, preferred);
        }
      }
      updateJunction(event);
    };

    const cancel = this._trackPointer(handle, down.pointerId, move, finish);
    for(const { view, pane } of moves) {
      view._cancelDrag = cancel;
      pane.handle.classList.add("is-dragging");
    }
  }

  private _trackPointer(
    handle: HTMLElement,
    id: number,
    move: (event: PointerEvent) => void,
    finish: (event?: PointerEvent) => void
  ) {
    handle.setPointerCapture(id);
    let frame = 0;

    const stop = (event?: PointerEvent) => {
      cancelAnimationFrame(frame);
      for(const listener of listeners) {
        listener.dispose();
      }
      if(handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
      finish(event);
    };

    const listeners = [
      listen(handle, "pointermove", (event) => {
        if(event.pointerId !== id) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => move(event));
      }),
      listen(handle, "pointerup", (event) => {
        if(event.pointerId === id) stop(event);
      }),
      listen(handle, "lostpointercapture", (event) => {
        if(event.pointerId === id) stop();
      }),
      listen(handle, "pointercancel", (event) => {
        if(event.pointerId === id) stop();
      }),
      listen(window, "blur", () => stop()),
      listen(window, "keydown", (event) => {
        if(event.key === "Escape") stop();
      })
    ];
    return () => stop();
  }
}
