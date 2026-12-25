import type { Anchor } from "../provider";

import { Component, type ComponentLike, type IComponent } from "../ui";

import "./hover-widget.css";

export type HoverWidgetPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export interface HoverWidgetOptions {
  id?: string
  title?: string
  text: string
  anchor: Anchor
  position: HoverWidgetPosition
}

const defaultOptions: HoverWidgetOptions = {
  text: "",
  anchor: {
    x: 0,
    y: 0
  },
  position: "bottom-right"
};

export interface IHoverWidget extends IComponent {
  title?: string
  text: string
  id?: string
}

export class HoverWidget extends Component<HTMLDivElement, HoverWidgetOptions> implements IHoverWidget {
  private readonly _content = <span className="hover-widget-content"/> as HTMLSpanElement;
  private _title?: HTMLHeadingElement;

  public constructor(target: ComponentLike, options: HoverWidgetOptions) {
    super(
      <div className="hover-widget" data-position={options.position}/> as HTMLDivElement,
      target,
      defaultOptions,
      options
    );

    if(options.id) this._element.id = options.id;
    this._content.textContent = options.text;
    this._element.append(this._content);
    if(options.title) this._setTitle(options.title);

    this._updatePosition();
    this._element.style.opacity = "1";
  }

  private _updatePosition() {
    const { anchor, position } = this._options;
    const { clientWidth, clientHeight } = this._element;
    const x = position.endsWith("left") ? anchor.x - clientWidth : anchor.x;
    const y = position.startsWith("top") ? anchor.y - clientHeight : anchor.y;

    this._element.style.left = x + "px";
    this._element.style.top = y + "px";
  }

  private _setTitle(title: string) {
    if(!title) {
      this._title?.remove();
      this._title = undefined;
      return;
    }

    if(!this._title) {
      this._title = <h1 className="hover-widget-title"/> as HTMLHeadingElement;
      this._element.prepend(this._title);
    }
    this._title.textContent = title;
  }

  public set title(title: string) {
    this._options.title = title;
    this._setTitle(title);
    this._updatePosition();
  }

  public get title(): string {
    return this._options.title;
  }

  public set text(text: string) {
    this._options.text = text;
    this._content.textContent = text;
    this._updatePosition();
  }

  public get text(): string {
    return this._options.text;
  }

  public get id() {
    return this._options.id;
  }
}
