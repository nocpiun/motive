import type { HoverWidget, HoverWidgetPosition } from "@/ui/hoverWidget/hover-widget";
import type { ContextMenuItemInfo } from "@/ui/contextMenu/context-menu";

import { createElement as createLucide, type IconNode } from "lucide";

import { Emitter, type Event } from "@/common/event";
import { Component, type ComponentLike, type IComponent, listen } from "@/ui/ui";
import { hoverProvider } from "@/ui/hoverWidget/hover-provider";

import "./button.css";
import { contextMenuProvider } from "../contextMenu/context-menu-provider";

type ButtonVariant = "primary" | "secondary" | "success" | "danger";

export interface ButtonOptions {
	text?: string
	variant?: ButtonVariant
	width?: number
	height?: number
	disabled?: boolean
	icon?: IconNode
	tooltip?: string
	tooltipPosition?: HoverWidgetPosition
	contextMenuItems?: ContextMenuItemInfo[]
	id?: string
}

const defaultOptions: ButtonOptions = {
	variant: "secondary",
	disabled: false,
	tooltipPosition: "bottom-right",
	contextMenuItems: []
};

export interface IButton extends IComponent {
	variant: ButtonVariant
	disabled: boolean
	id?: string

	/**
	 * Set the button's icon
	 *
	 * @param icon The new icon
	 */
	setIcon(icon: IconNode): void
	/**
	 * Set the button's tooltip
	 *
	 * @param text The new tooltip text
	 */
	setTooltip(text: string): void

	onClick: Event<MouseEvent>
}

export class Button extends Component<HTMLButtonElement, ButtonOptions> implements IButton {
	// events
	private _onClick = new Emitter<MouseEvent>();

	private _tooltipWidget: HoverWidget | null = null;

	public constructor(target: ComponentLike, _options: ButtonOptions = {}) {
		super(
			(
				<button type="button" className="button">
					{
						_options.icon
						&& (
							<div className="icon-wrapper">
								{createLucide(_options.icon)}
							</div>
						)
					}
					{_options.text && <span>{_options.text}</span>}
				</button>
			) as HTMLButtonElement,
			target,
			defaultOptions,
			_options
		);

		this._register(listen(this._element, "click", (event) => {
			if(!this.disabled) this._onClick.fire(event);
		}));
		if(!this._options.text && this._options.tooltip) this._element.setAttribute("aria-label", this._options.tooltip);
		this._element.classList.add(`button-${this._options.variant}`);
		if(!this._options.text) this._element.classList.add("button-icon-only");
		if(this._options.disabled) this.disabled = this._options.disabled;
		if(this._options.width) this._element.style.width = `${this._options.width}px`;
		if(this._options.height) this._element.style.height = `${this._options.height}px`;
		if(this._options.id) this._element.id = this._options.id;

		if(this._options.contextMenuItems?.length) {
			this._register(contextMenuProvider.registerContextMenu(this, this._options.contextMenuItems));
		}

		this._register(this._onClick);
		if(this._options.tooltip) {
			this._register(this.onHover(() => {
				const rect = this._element.getBoundingClientRect();

				this._tooltipWidget = hoverProvider.createTextHoverWidget(this._options.tooltip, {
					x: rect.left,
					y: rect.top + rect.height,
				}, this._options.tooltipPosition);
			}));
			this._register(this.onUnhover(() => {
				if(this._tooltipWidget) hoverProvider.hide(this._tooltipWidget);
				this._tooltipWidget = null;
			}));
		}
	}

	public set variant(variant) {
		this._element.classList.remove(`button-${this._options.variant}`);
		this._element.classList.add(`button-${variant}`);
		this._options.variant = variant;
	}

	public get variant() {
		return this._options.variant;
	}

	public set disabled(disabled) {
		disabled
			? this._element.classList.add("button-disabled")
			: this._element.classList.remove("button-disabled");

		this._element.disabled = disabled;
		this._options.disabled = disabled;
	}

	public get disabled() {
		return this._options.disabled;
	}

	public get id() {
		return this._options.id;
	}

	public setIcon(icon: IconNode) {
		let wrapper = this._element.querySelector(".icon-wrapper");
		if(!wrapper) {
			wrapper = document.createElement("div");
			wrapper.className = "icon-wrapper";
			this._element.prepend(wrapper);
		}
		wrapper.replaceChildren(createLucide(icon));
	}

	public setTooltip(text: string) {
		this._options.tooltip = text;
		if(!this._options.text) this._element.setAttribute("aria-label", text);
		if(this._tooltipWidget) this._tooltipWidget.text = text;
	}

	public get onClick() {
		return this._onClick.event;
	}

	public override dispose() {
		super.dispose();

		if(this._tooltipWidget) hoverProvider.hide(this._tooltipWidget);
		this._tooltipWidget = null;
	}
}
