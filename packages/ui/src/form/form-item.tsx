import type { FormField, FormValidationMessages, FormValue } from "./form-field";

import { createElement as createLucide } from "lucide";

import { Disposable, type IDisposable } from "@motive/core";

import { Switcher } from "../switcher/switcher";
import { Toggle } from "../toggle/toggle";
import { Input } from "./input/input";
import { NumberInput } from "./input/number-input";
import { Select } from "./select/select";

import "./form-item.css";

type ItemControl = Input | NumberInput | Select | Toggle | Switcher;

interface IFormItem extends IDisposable {
  readonly element: HTMLDivElement
  readonly control: ItemControl
  readonly initialValue: FormValue
  value: FormValue

  reset(): void
  focus(): void
  validate(): boolean
}

function createControl(parent: Element, item: FormField, value: FormValue) {
  switch(item.type) {
    case "switcher":
      return new Switcher(parent, {
        ...item.controlOptions,
        defaultValue: value === true
      });
    case "toggle":
      return new Toggle(parent, {
        ...item.controlOptions,
        defaultValue: value === true
      });
    case "select":
      return new Select(parent, {
        ...item.controlOptions,
        defaultValue: value === null ? null : String(value)
      });
    default:
      if(item.controlOptions?.type === "number") {
        return new NumberInput(parent, {
          ...item.controlOptions,
          ariaLabel: item.name,
          defaultValue: typeof value === "number" ? value : null
        });
      }
      return new Input(parent, {
        ...item.controlOptions,
        defaultValue: String(value ?? "")
      });
  }
}

let nextItemId = 0;

export class FormItem extends Disposable implements IFormItem {
  public readonly element: HTMLDivElement;
  public readonly control: ItemControl;
  public readonly initialValue: FormValue;

  private readonly _target: HTMLElement;
  private readonly _error: HTMLDivElement;
  private readonly _describedBy: string;
  private readonly _required: boolean;
  private readonly _validator?: (value: FormValue) => string | null;

  public constructor(
    key: string,
    item: FormField,
    value: FormValue,
    private readonly _messages: FormValidationMessages
  ) {
    super();

    const id = `mt-form-item-${++nextItemId}`;
    const container = <div className="form-item-control"/> as HTMLDivElement;
    this.control = this._register(createControl(container, item, value));
    this.initialValue = this.value;
    this._required = item.required ?? false;
    this._validator = item.validator;

    const field = (
      this.control instanceof NumberInput ? this.control.input : this.control
    );
    this._target = (
      field instanceof Select
      ? field.element.querySelector("button")
      : field.element
    );
    this._configureTarget(id, item.name);

    const describedBy: string[] = [];
    if(item.description) describedBy.push(`${id}-description`);
    if(item.unit) {
      describedBy.push(`${id}-unit`);
      container.appendChild(
        <span className="form-item-unit" id={`${id}-unit`}>{item.unit}</span>
      );
    }
    this._describedBy = describedBy.join(" ");
    if(this._describedBy) {
      this._target.setAttribute("aria-describedby", this._describedBy);
    }

    this._error = (
      <div className="form-item-error" id={`${id}-error`} role="alert" hidden/>
    ) as HTMLDivElement;
    this.element = this._createRow(key, item, id, container);

    // Only recheck fields that have already failed validation.
    const recheck = () => {
      if(!this._error.hidden) this.validate();
    };
    if(field instanceof Input) {
      this._register(field.onInput(recheck));
    } else {
      this._register(this.control.onDidChange(recheck));
    }
  }

  private _configureTarget(id: string, name: string) {
    const target = this._target;
    target.id ||= id;
    target.setAttribute("aria-label", name);
    if(!this._required) return;

    if(target instanceof HTMLInputElement) {
      target.required = true;
    } else {
      target.setAttribute("aria-required", "true");
    }
  }

  private _createRow(
    key: string,
    item: FormField,
    id: string,
    container: HTMLElement
  ) {
    return (
      <div className="form-item" data-field={key} data-type={item.type ?? "input"}>
        <div className="form-item-info">
          {item.icon && (
            <span className="form-item-icon" aria-hidden="true">
              {createLucide(item.icon)}
            </span>
          )}
          <label className="form-item-label" htmlFor={this._target.id}>
            {item.name}
            {item.symbol && <span className="form-item-symbol">{item.symbol}</span>}
            {this._required && (
              <span className="form-item-required" aria-hidden="true">*</span>
            )}
          </label>
        </div>
        {container}
        {item.description && (
          <div className="form-item-description" id={`${id}-description`}>
            {item.description}
          </div>
        )}
        {this._error}
      </div>
    ) as HTMLDivElement;
  }

  public get value(): FormValue {
    return this.control.value;
  }

  public set value(value: FormValue) {
    const control = this.control;
    if(control instanceof NumberInput) {
      control.value = typeof value === "number" ? value : null;
    } else if(control instanceof Input) {
      control.value = String(value ?? "");
    } else if(control instanceof Select) {
      control.value = value === null ? null : String(value);
    } else if(typeof value === "boolean") {
      control.value = value;
    } else {
      throw new TypeError(`Expected a boolean for field "${this.element.dataset.field}".`);
    }
    if(!this._error.hidden) this.validate();
  }

  public reset() {
    this.control.reset();
    this._setError(null);
  }

  public focus() {
    this.control.focus();
    this.element.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  public validate() {
    const control = this.control;
    if(control.disabled || control.readOnly) {
      this._setError(null);
      return true;
    }
    const valid = control.validate();
    // An unfinished IME composition cannot be submitted or validated yet.
    if(
      !valid
      && this._target instanceof HTMLInputElement
      && this._target.validity.valid
    ) return false;
    const message = this._getError();
    this._setError(message);
    return valid && !message;
  }

  private _getError() {
    const value = this.value;
    const input = this._target instanceof HTMLInputElement ? this._target : null;
    const messages = this._messages;
    if(input?.validity.badInput) return messages.invalidNumber ?? input.validationMessage;
    const missing = value === null || value === "" || value === false;
    if(
      input?.validity.valueMissing
      || (this._required && missing)
    ) {
      return messages.required || input?.validationMessage || "Required";
    }
    const custom = this._validator?.(value);
    if(custom) return custom;
    if(!input || input.validity.valid) return null;
    if(input.validity.rangeUnderflow && messages.min) return messages.min(Number(input.min));
    if(input.validity.rangeOverflow && messages.max) return messages.max(Number(input.max));
    if(input.validity.stepMismatch && messages.step) return messages.step(Number(input.step));
    return input.validationMessage;
  }

  private _setError(message: string | null) {
    if(this._error.textContent === (message ?? "")) return;
    this._error.hidden = !message;
    this._error.textContent = message ?? "";
    if(message) {
      this._target.setAttribute("aria-invalid", "true");
      const ids = [this._describedBy, this._error.id].filter(Boolean);
      this._target.setAttribute("aria-describedby", ids.join(" "));
    } else {
      this._target.removeAttribute("aria-invalid");
      if(this._describedBy) {
        this._target.setAttribute("aria-describedby", this._describedBy);
      } else {
        this._target.removeAttribute("aria-describedby");
      }
    }
  }
}
