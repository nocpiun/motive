import { Emitter, type Event } from "@motive/core";

import { type ComponentLike, listen } from "../../ui";
import { configureField, type FieldOptions, FormControl, type IFormControl } from "../control";

import "./input.css";

type InputType = "text" | "number";

export interface InputOptions extends FieldOptions {
  type?: InputType
  maxLength?: number
  minValue?: number
  maxValue?: number
  step?: number | "any"
}

const defaultOptions: InputOptions = {
  type: "text",
  placeholder: "",
  defaultValue: ""
};

export interface IInput extends IFormControl<string> {
  type(text: string): void
  onInput: Event<string>
}

export class Input extends FormControl<string, InputOptions, HTMLInputElement> implements IInput {
  private readonly _onInput = this._register(new Emitter<string>());
  private _committed: string;
  private _composing = false;
  private _compositionValue: string | null = null;

  public constructor(target: ComponentLike, options?: InputOptions) {
    super(<input className="input"/> as HTMLInputElement, target, defaultOptions, options);

    const input = this._element;
    const {
      type,
      placeholder,
      maxLength,
      minValue,
      maxValue,
      step
    } = this._options;

    configureField(input, this._options);
    input.dataset.type = type;
    input.type = type;
    input.placeholder = placeholder;

    if(type === "number") {
      const hasStep = typeof step === "number" && Number.isFinite(step) && step > 0;
      input.step = hasStep ? String(step) : "any";
      input.required = true;
      if(Number.isFinite(minValue)) input.min = String(minValue);
      if(Number.isFinite(maxValue)) input.max = String(maxValue);
    } else if(Number.isInteger(maxLength) && maxLength >= 0) {
      input.maxLength = maxLength;
    }

    this.disabled = this._options.disabled;
    this.readOnly = this._options.readOnly;
    this.reset();

    this._initListeners();
  }

  private _initListeners() {
    const input = this._element;
    this._register(listen(input, "compositionstart", () => {
      this._composing = true;
      this._compositionValue = this.value;
    }));
    this._register(listen(input, "compositionend", () => {
      this._composing = false;
      this._handleInput(true);
    }));
    this._register(listen(input, "input", (event) => {
      if(!this._composing && !(event as InputEvent).isComposing) this._handleInput(false);
    }));
    this._register(listen(input, "change", () => this._commit()));
  }

  private _handleInput(compositionEnd: boolean) {
    if(this.disabled || this.readOnly) return;
    this._limitLength();
    // Browsers can deliver the final input event on either side of compositionend.
    const previous = this._compositionValue;
    this._compositionValue = compositionEnd ? this.value : null;
    if(this.value !== previous) this._onInput.fire(this.value);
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
      || !this.validate()
      || this.value === this._committed
    ) return;
    this._committed = this.value;
    this._onDidChange.fire(this.value);
  }

  public override validate() {
    if(this._composing) return false;
    this._limitLength();
    return this._element.validity.valid;
  }

  public set value(value: string) {
    this._compositionValue = null;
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
    if(this.disabled || this.readOnly || this._composing) return;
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
