import type { HoverWidget, HoverWidgetPosition } from "../hover-widget/hover-widget";
import type { ContextMenuItemInfo } from "../context-menu/context-menu";

import { createElement as createLucide, type IconNode } from "lucide";

import { Emitter, type Event } from "@motive/core";

import { Component, type ComponentLike, type IComponent, listen } from "../ui";
import { hoverProvider } from "../hover-widget/hover-provider";
import { contextMenuProvider } from "../context-menu/context-menu-provider";

import "./button.css";

export type ButtonColor = "primary" | "secondary" | "success" | "danger";
export type ButtonVariant = "solid" | "outline" | "ghost";
export type ButtonSize = "small" | "medium" | "large";

export interface ButtonOptions {
  text?: string
  color?: ButtonColor
  variant?: ButtonVariant
  size?: ButtonSize
  width?: number
  height?: number
  disabled?: boolean
  loading?: boolean
  icon?: IconNode
  ariaLabel?: string
  tooltip?: string
  tooltipPosition?: HoverWidgetPosition
  contextMenuItems?: ContextMenuItemInfo[]
  id?: string
}

const defaultOptions: ButtonOptions = {
  color: "secondary",
  variant: "solid",
  size: "medium",
  disabled: false,
  loading: false,
  tooltipPosition: "bottom-right"
};

export interface IButton extends IComponent {
  color: ButtonColor
  variant: ButtonVariant
  size: ButtonSize
  disabled: boolean
  loading: boolean
  id?: string

  setIcon(icon: IconNode): void
  setTooltip(text: string): void
  onClick: Event<MouseEvent>
}

export class Button extends Component<HTMLButtonElement, ButtonOptions> implements IButton {
  private readonly _onClick = this._register(new Emitter<MouseEvent>());
  private _tooltipWidget: HoverWidget | null = null;

  public constructor(target: ComponentLike, options: ButtonOptions = {}) {
    super(
      <button type="button" className="button">
        {options.text && <span>{options.text}</span>}
      </button> as HTMLButtonElement,
      target,
      defaultOptions,
      options
    );

    this._element.classList.add(
      `button-${this.color}`,
      `button-${this.variant}`,
      `button-${this.size}`
    );

    if(!options.text) this._element.classList.add("button-icon-only");
    if(options.icon) this.setIcon(options.icon);
    if(options.ariaLabel) this._element.setAttribute("aria-label", options.ariaLabel);
    if(options.tooltip) this.setTooltip(options.tooltip);
    if(options.width) this._element.style.width = `${options.width}px`;
    if(options.height) this._element.style.setProperty("--mt-button-height", `${options.height}px`);
    if(options.id) this._element.id = options.id;
    this._syncState();

    this._initListeners();
  }

  private _initListeners() {
    this._register(listen(this._element, "click", (event) => {
      if(!this._element.disabled) this._onClick.fire(event);
    }));

    const items = this._options.contextMenuItems;
    if(items?.length) {
      this._register(contextMenuProvider.registerContextMenu(this, items));
    }

    this._register(this.onHover(() => this._showTooltip()));
    this._register(this.onUnhover(() => this._hideTooltip()));
    this._register(listen(this._element, "focus", () => {
      if(this._element.matches(":focus-visible")) this._showTooltip();
    }));
    this._register(listen(this._element, "blur", () => this._hideTooltip()));
    this._register(listen(this._element, "keydown", (event) => {
      if(event.key !== "Escape" || !this._tooltipWidget?.element) return;
      event.stopPropagation();
      this._hideTooltip();
    }));
  }

  private _showTooltip() {
    const { tooltip, tooltipPosition } = this._options;
    if(!tooltip || this._tooltipWidget?.element || this.loading) return;
    // Keyboard focus can move to a different button while the pointer stays put.
    hoverProvider.clearHoverWidgets();
    const rect = this._element.getBoundingClientRect();
    this._tooltipWidget = hoverProvider.createTextHoverWidget(tooltip, {
      x: rect.left,
      y: tooltipPosition.startsWith("top") ? rect.top - 4 : rect.bottom + 4
    }, tooltipPosition);
  }

  private _hideTooltip() {
    if(this._tooltipWidget) hoverProvider.hide(this._tooltipWidget);
    this._tooltipWidget = null;
  }

  private _syncState() {
    this._element.disabled = this.disabled || this.loading;
    this._element.classList.toggle("button-disabled", this.disabled);
    if(this.loading) {
      this._element.setAttribute("aria-busy", "true");
      this._hideTooltip();
    } else {
      this._element.removeAttribute("aria-busy");
    }
  }

  public set color(color: ButtonColor) {
    this._element.classList.replace(`button-${this.color}`, `button-${color}`);
    this._options.color = color;
  }

  public get color() {
    return this._options.color;
  }

  public set variant(variant: ButtonVariant) {
    this._element.classList.replace(`button-${this.variant}`, `button-${variant}`);
    this._options.variant = variant;
  }

  public get variant() {
    return this._options.variant;
  }

  public set size(size: ButtonSize) {
    this._element.classList.replace(`button-${this.size}`, `button-${size}`);
    this._options.size = size;
  }

  public get size() {
    return this._options.size;
  }

  public set disabled(disabled: boolean) {
    this._options.disabled = disabled;
    this._syncState();
  }

  public get disabled() {
    return this._options.disabled;
  }

  public set loading(loading: boolean) {
    this._options.loading = loading;
    this._syncState();
  }

  public get loading() {
    return this._options.loading;
  }

  public get id() {
    return this._options.id;
  }

  public setIcon(icon: IconNode) {
    let wrapper = this._element.querySelector(".icon-wrapper");
    if(!wrapper) {
      wrapper = document.createElement("span");
      wrapper.className = "icon-wrapper";
      wrapper.setAttribute("aria-hidden", "true");
      this._element.prepend(wrapper);
    }
    wrapper.replaceChildren(createLucide(icon));
  }

  public setTooltip(text: string) {
    this._options.tooltip = text;
    if(!this._options.text && !this._options.ariaLabel) {
      this._element.setAttribute("aria-label", text);
    }

    if(!text) {
      this._hideTooltip();
    } else if(this._tooltipWidget?.element) {
      this._tooltipWidget.text = text;
    }
  }

  public get onClick() {
    return this._onClick.event;
  }

  public override dispose() {
    this._hideTooltip();
    super.dispose();
  }
}
