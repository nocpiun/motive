import type { IFormControl } from "../form/control";
import type { ComponentLike } from "../ui";

import { Emitter } from "@motive/core";

import { Button, type ButtonOptions, type IButton } from "../button/button";

import "./switcher.css";

export interface SwitcherOptions extends ButtonOptions {
  defaultValue?: boolean
  readOnly?: boolean
}

interface ISwitcher extends IButton, IFormControl<boolean> {
  readonly isActive: boolean

  select(): void
}

export class Switcher extends Button implements ISwitcher {
  private readonly _onDidChange = this._register(new Emitter<boolean>());
  private readonly _defaultValue: boolean;
  private _value = false;
  private _readOnly = false;

  public constructor(target: ComponentLike, options: SwitcherOptions = {}) {
    super(target, options);
    this._defaultValue = options.defaultValue ?? false;
    this._element.classList.add("switcher");
    this.readOnly = options.readOnly ?? false;
    this.reset();
    this._register(this.onClick(() => this._change(!this.value)));
  }

  private _change(value: boolean) {
    if(this.disabled || this.loading || this.readOnly || this.value === value) return;
    this.value = value;
    this._onDidChange.fire(value);
  }

  public select() {
    this._change(true);
  }

  public get value() {
    return this._value;
  }

  public set value(value: boolean) {
    this._value = value;
    this._element.classList.toggle("switcher-active", value);
    this._element.setAttribute("aria-pressed", String(value));
  }

  public get isActive() {
    return this.value;
  }

  public get readOnly() {
    return this._readOnly;
  }

  public set readOnly(value: boolean) {
    this._readOnly = value;
    if(value) {
      this._element.setAttribute("aria-disabled", "true");
    } else {
      this._element.removeAttribute("aria-disabled");
    }
  }

  public reset() {
    this.value = this._defaultValue;
  }

  public focus() {
    this._element.focus();
  }

  public validate() {
    return true;
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }
}
