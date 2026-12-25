import type { IFormControl } from "../control";
import type { InputOptions } from "./input";

import { Minus, Plus } from "lucide";

import { Emitter, type Event as ComponentEvent } from "@motive/core";

import { type ComponentLike, listen } from "../../ui";
import { type IInputGroup, InputGroup, type InputGroupButton } from "./input-group";

import "./number-input.css";

export interface NumberInputOptions
  extends Omit<InputOptions, "type" | "maxLength" | "defaultValue"> {
  defaultValue?: number | null
  /** Increment for free-form decimals (step="any"). A numeric step also constrains manual input. */
  increment?: number
  incrementLabel?: string
  decrementLabel?: string
}

interface INumberInput extends IInputGroup, IFormControl<number | null> {
  stepUp(): void
  stepDown(): void

  onInput: ComponentEvent<number | null>
  onDidChange: ComponentEvent<number>
}

function decimalPlaces(value: number) {
  const [coefficient, exponent = "0"] = String(value).split("e");
  return Math.max(0, (coefficient.split(".")[1]?.length ?? 0) - Number(exponent));
}

export class NumberInput extends InputGroup implements INumberInput {
  private readonly _onInput = this._register(new Emitter<number | null>());
  private readonly _onDidChange = this._register(new Emitter<number>());
  private readonly _decrease: InputGroupButton;
  private readonly _increase: InputGroupButton;
  private readonly _increment: number;
  private _committed: number | null;

  public constructor(target: ComponentLike, options: NumberInputOptions = {}) {
    const {
      defaultValue,
      increment,
      incrementLabel,
      decrementLabel,
      ...field
    } = options;

    super(target, {
      ...field,
      type: "number",
      defaultValue: String(defaultValue ?? "")
    });

    this._element.classList.add("number-input");
    this._increment = Number.isFinite(increment) && increment > 0 ? increment : 1;

    const label = (action: string) => [action, field.ariaLabel].filter(Boolean).join(" ");
    this._decrease = this.addButton({
      icon: Minus,
      ariaLabel: label(decrementLabel ?? "−")
    }, () => this.stepDown());
    this._increase = this.addButton({
      icon: Plus,
      ariaLabel: label(incrementLabel ?? "+")
    }, () => this.stepUp());

    this._committed = this.value;
    this._syncButtons();

    this._register(this.input.onInput(() => {
      this._syncButtons();
      this._onInput.fire(this.value);
    }));
    this._register(this.input.onDidChange(() => {
      const value = this.value;
      if(value === null || value === this._committed) return;
      this._committed = value;
      this._onDidChange.fire(value);
    }));
    this._register(listen(this.input.element, "keydown", (event) => {
      if(event.isComposing || event.ctrlKey || event.metaKey) return;
      if(event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      this._step(event.key === "ArrowUp" ? 1 : -1);
    }));
  }

  public get value() {
    const value = this.input.element.valueAsNumber;
    return Number.isFinite(value) ? value : null;
  }

  public set value(value: number | null) {
    this.input.value = String(value ?? "");
    this._committed = this.value;
    this._syncButtons();
  }

  public override reset() {
    super.reset();
    this._committed = this.value;
    this._syncButtons();
  }

  public stepUp() {
    this._step(1);
  }

  public stepDown() {
    this._step(-1);
  }

  private _step(direction: 1 | -1) {
    if(this.disabled || this.readOnly) return;
    const next = this._nextValue(direction);
    if(next === null) return;
    const input = this.input.element;
    input.valueAsNumber = next;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  private _nextValue(direction: 1 | -1): number | null {
    const input = this.input.element;
    if(input.step !== "any") {
      // Ask the browser to resolve off-step edits and limits without touching the user's edit.
      const probe = input.cloneNode() as HTMLInputElement;
      if(direction === 1) {
        probe.stepUp();
      } else {
        probe.stepDown();
      }
      const next = probe.valueAsNumber;
      if(!probe.validity.valid || !Number.isFinite(next)) return null;
      if(this.value !== null && (next - this.value) * direction <= 0) return null;
      return next;
    }

    // Native stepping throws for step="any". Retain the precision of both operands.
    const min = input.min ? Number(input.min) : -Infinity;
    const max = input.max ? Number(input.max) : Infinity;
    if(min > max) return null;

    const current = this.value ?? 0;
    const places = Math.max(decimalPlaces(current), decimalPlaces(this._increment));
    const sum = current + direction * this._increment;
    const next = places <= 100 ? Number(sum.toFixed(places)) : sum;

    if(current < min || current > max) {
      if(current < min && direction < 0) return null;
      if(current > max && direction > 0) return null;
      return Math.min(max, Math.max(min, next));
    }
    if(!Number.isFinite(next) || next < min || next > max || next === current) return null;
    return next;
  }

  protected override _syncButtons() {
    super._syncButtons();
    if(this.disabled || this.readOnly) return;
    const active = document.activeElement;
    this._decrease.disabled = this._nextValue(-1) === null;
    this._increase.disabled = this._nextValue(1) === null;
    if(active === this._decrease.element && this._decrease.disabled) this.focus();
    if(active === this._increase.element && this._increase.disabled) this.focus();
  }

  public get onInput() {
    return this._onInput.event;
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }
}
