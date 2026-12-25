import { Disposable, Emitter, type Event, type IDisposable } from "@motive/core";

export interface IComponent<E extends HTMLElement = HTMLElement> extends IDisposable {
  element: E

  onHover: Event<MouseEvent>
  onUnhover: Event<MouseEvent>
}

export type ComponentLike<E extends HTMLElement = HTMLElement> = E | Element | IComponent<E>;

/**
 * Append an element to a component or an element
 *
 * @param element The element to append
 * @param target The target to be appended
 */
function append(element: HTMLElement, target: ComponentLike): void {
  const parent = target instanceof Element ? target : target.element;
  parent.appendChild(element);
}

export function listen<K extends keyof GlobalEventHandlersEventMap>(
  target: EventTarget,
  event: K,
  listener: (e: GlobalEventHandlersEventMap[K]) => void
): IDisposable {
  target.addEventListener(event, listener as EventListener);
  return { dispose: () => target.removeEventListener(event, listener as EventListener) };
}

/**
 * A component is a basic unit in the UI, holding and managing an element and its child(ren),
 * providing some basic events to use.
 *
 * A component can be registered to a `Provider`.
 */
export abstract class Component<E extends HTMLElement = HTMLElement, O = unknown> extends Disposable implements IComponent<E> {
  protected readonly _options: O;

  private readonly _onHover = this._register(new Emitter<MouseEvent>());
  private readonly _onUnhover = this._register(new Emitter<MouseEvent>());

  protected constructor(
    protected _element: E,
    target: ComponentLike,
    defaultOptions: O,
    options?: O
  ) {
    super();

    this._options = { ...defaultOptions, ...options };
    append(this._element, target);

    this._element.setAttribute("data-component", "");

    this._register(listen(this._element, "mouseenter", (e) => this._onHover.fire(e)));
    this._register(listen(this._element, "mouseleave", (e) => this._onUnhover.fire(e)));
  }

  public get element(): E {
    return this._element;
  }

  public get onHover() {
    return this._onHover.event;
  }

  public get onUnhover() {
    return this._onUnhover.event;
  }

  public override dispose() {
    if(this._isDisposed) return;
    try {
      super.dispose();
    } finally {
      this._element.remove();
      this._element = null;
    }
  }
}

/**
 * A utility function to create DOM element and append the element to a component or an element.
 *
 * @returns The new element
 */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  target: ComponentLike
): HTMLElementTagNameMap[K] {
  const elem = document.createElement(tagName);
  append(elem, target);

  return elem;
}
