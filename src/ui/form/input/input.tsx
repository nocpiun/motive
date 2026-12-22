import { Emitter, type Event } from "@/common/event";
import { type ComponentLike, listen } from "@/ui/ui";
import { FormControl, type IFormControl, type FormControlOptions } from "@/ui/form/control";

import "./input.css";

type InputType = "text" | "number";

export interface InputOptions extends FormControlOptions {
	type?: InputType
	placeholder?: string
	defaultValue?: string
	width?: number
	height?: number
	maxLength?: number
	minValue?: number // number type input only
	maxValue?: number // number type input only
}

const defaultOptions: InputOptions = {
	type: "text",
	placeholder: "",
	defaultValue: "",
	width: 200
};

export interface IInput extends IFormControl<string> {
	type(text: string): void
	onInput: Event<string>
}

export class Input extends FormControl<string, InputOptions, HTMLInputElement> implements IInput {
	private readonly _onInput = this._register(new Emitter<string>());
	private _committed: string;
	private _composing = false;

	public constructor(target: ComponentLike, options?: InputOptions) {
		super(<input className="input"/> as HTMLInputElement, target, defaultOptions, options);
		const input = this._element;
		const { type, minValue, maxValue, maxLength, width, height } = this._options;
		input.dataset.type = type;
		input.type = type;
		if(type === "number") {
			input.step = "any";
			input.required = true;
			if(Number.isFinite(minValue)) input.min = String(minValue);
			if(Number.isFinite(maxValue)) input.max = String(maxValue);
		} else if(Number.isFinite(maxLength)) {
			input.maxLength = maxLength;
		}
		input.placeholder = this._options.placeholder;
		if(width) input.style.width = width + "px";
		if(height) input.style.height = height + "px";
		this.disabled = this._options.disabled;
		this.readOnly = this._options.readOnly;
		this.reset();

		this._register(listen(input, "compositionstart", () => {
			this._composing = true;
		}));
		this._register(listen(input, "compositionend", () => {
			this._composing = false;
			this._limitLength();
		}));
		this._register(listen(input, "input", () => {
			if(this._composing || this.disabled || this.readOnly) return;
			this._limitLength();
			this._onInput.fire(this.value);
		}));
		this._register(listen(input, "change", () => this._commit()));
	}

	private _limitLength() {
		const { maxLength, value } = this._element;
		if(
			this._element.type === "text"
			&& maxLength >= 0
			&& value.length > maxLength
		) {
			// Do not leave half of a UTF-16 pair when truncating a pasted value.
			this._element.value = value.slice(0, maxLength).replace(/[\uD800-\uDBFF]$/, "");
		}
	}

	private _commit() {
		if(
			this.disabled
			|| this.readOnly
			|| this._composing
			|| !this.validate()
			|| this.value === this._committed
		) return;
		this._committed = this.value;
		this._onDidChange.fire(this.value);
	}

	public override validate() {
		this._limitLength();
		return this._element.validity.valid;
	}

	public set value(value: string) {
		this._element.value = value;
		this._limitLength();
		this._committed = this.value;
	}

	public get value() {
		return this._element.value;
	}

	public set disabled(disabled: boolean) {
		this._element.classList.toggle("input-disabled", disabled);
		this._element.disabled = disabled;
	}

	public get disabled() {
		return this._element.disabled;
	}

	public set readOnly(readOnly: boolean) {
		this._element.readOnly = readOnly;
	}

	public get readOnly() {
		return this._element.readOnly;
	}

	public type(text: string) {
		if(this.disabled || this.readOnly) return;
		const previous = this.value;
		this._element.value += text;
		this._limitLength();
		if(!this._element.validity.valid) {
			this._element.value = previous;
			return;
		}
		if(this.value === previous) return;
		this._onInput.fire(this.value);
		this._commit();
	}

	public reset() {
		this.value = this._options.defaultValue;
	}

	public get onInput() {
		return this._onInput.event;
	}
}
