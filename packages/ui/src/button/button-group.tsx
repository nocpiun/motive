import { Emitter, type Event, type Listener } from "@motive/core";
import { Component, type ComponentLike, type IComponent } from "../ui";
import { Switcher, type SwitcherOptions } from "../switcher/switcher";

import { Button, type ButtonOptions } from "./button";

import "./button.css";

export interface ButtonGroupOptions {
	variant?: "primary" | "secondary" | "success" | "danger"
	width?: number
	height?: number
	disabled?: boolean
}

const defaultOptions: ButtonGroupOptions = {
	variant: "secondary",
	disabled: false
};

interface IButtonGroup extends IComponent {
	/**
	 * Add a new button to the button group
	 *
	 * @param options The options of the new button
	 * @param onClick The `onClick` listener of the new button
	 */
	addButton(options: ButtonOptions, onClick?: Listener<MouseEvent>): Button
	/**
	 * Add a new switcher to the button group
	 *
	 * @param options The options of the new switcher
	 * @param onDidChange The `onDidChange` listener of the new switcher
	 */
	addSwitcher(options: SwitcherOptions, onDidChange?: Listener<boolean>): Switcher

	onDidAdd: Event<Button>
}

export class ButtonGroup extends Component<HTMLDivElement, ButtonGroupOptions> implements IButtonGroup {
	// events
	private _onDidAdd = new Emitter<Button>();

	public constructor(target: ComponentLike, _options?: ButtonGroupOptions) {
		super(
			<div class="button-group"/> as HTMLDivElement,
			target,
			defaultOptions,
			_options
		);

		this._register(this._onDidAdd);
	}

	private _applyOptions(button: Button) {
		const { variant, disabled, width, height } = this._options;
		if(variant) button.variant = variant;
		if(disabled) button.disabled = true;
		if(width) button.element.style.width = width + "px";
		if(height) button.element.style.height = height + "px";
	}

	public addButton(options: ButtonOptions, onClick?: Listener<MouseEvent>) {
		const button = new Button(this, options);
		button.element.classList.add("grouped");
		this._applyOptions(button);

		if(onClick) button.onClick(onClick);

		this._register(button);
		this._onDidAdd.fire(button);
		return button;
	}

	public addSwitcher(options: SwitcherOptions, onDidChange?: Listener<boolean>) {
		const switcher = new Switcher(this, options);
		switcher.element.classList.add("grouped");
		this._applyOptions(switcher);

		if(onDidChange) switcher.onDidChange(onDidChange);

		this._register(switcher);
		this._onDidAdd.fire(switcher);
		return switcher;
	}

	public get onDidAdd() {
		return this._onDidAdd.event;
	}
}
