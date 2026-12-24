import type { IFormControl } from "./control";

import { createElement as createLucide, type IconNode } from "lucide";

import { deepClone, Emitter, type Event } from "@motive/core";
import { Component, type ComponentLike, type IComponent, listen } from "../ui";
import { Switcher, type SwitcherOptions } from "../switcher/switcher";
import { Toggle, type ToggleOptions } from "../toggle/toggle";

import { Input, type InputOptions } from "./input/input";
import { Select, type SelectOptions } from "./select/select";

import "./form.css";

export interface FormField<V = any> {
  name: string
  description?: string
  icon?: IconNode
  value: V
  type?: "input" | "switcher" | "select" | "toggle"
  controlOptions?: (
    Omit<InputOptions, "defaultValue">
    | Omit<SwitcherOptions, "defaultValue">
    | Omit<SelectOptions, "defaultValue">
    | Omit<ToggleOptions, "defaultValue">
  )
}

export type FormFields<I extends FormField = FormField> = Record<string, I>;

export interface FormOptions {
  id?: string
}

const defaultOptions: FormOptions = { };

export interface IForm extends IComponent {
  id?: string

  registerList<I extends FormField>(list: FormFields<I>): void
  unregisterList(): void
  readValues(): FormFields | null
  submit(): FormFields | null

  onSubmit: Event<FormFields>
}

export class Form extends Component<HTMLFormElement, FormOptions> implements IForm {
  // events
  private readonly _onSubmit = this._register(new Emitter<FormFields>());

  private _list: FormFields | null = null;
  private readonly _controls = new Map<string, IFormControl<string | boolean | null>>();

  public constructor(target: ComponentLike, _options?: FormOptions) {
    super(
      (
        <form className="form"></form>
      ) as HTMLFormElement,
      target,
      defaultOptions,
      _options
    );

    if(this._options.id) this._element.id = this._options.id;

    this._register(listen(this._element, "submit", (e) => e.preventDefault()));
  }

  public get id() {
    return this._options.id;
  }

  private _addItem(key: string, item: FormField) {
    const itemElem = (
      <div className="form-item" id={key}>
        {
          item.description && (
            <div className="form-item-description">
              <span>{item.description}</span>
            </div>
          )
        }
        <div className="form-item-main">
          <div className="form-item-label">
            {item.icon && (
              <div className="icon-wrapper">
                {createLucide(item.icon)}
              </div>
            )}
            <span>{item.name}</span>
          </div>
          <div className="form-item-control"/>
        </div>
      </div>
    );
    const controlContainer = itemElem.querySelector(".form-item-control");
    const control = this._createControl(controlContainer, item);
    const target = control instanceof Select ? control.element.querySelector("button") : control.element;
    target.setAttribute("aria-label", item.name);
    this._controls.set(key, control);
    this._element.appendChild(itemElem);
  }

  private _createControl(parent: Element, item: FormField) {
    const defaultValue = item.value;
    switch(item.type) {
      case "switcher":
        return new Switcher(parent, { ...item.controlOptions as SwitcherOptions, defaultValue });
      case "toggle":
        return new Toggle(parent, { ...item.controlOptions as ToggleOptions, defaultValue });
      case "select":
        return new Select(parent, { ...item.controlOptions as SelectOptions, defaultValue });
      default:
        return new Input(parent, { ...item.controlOptions as InputOptions, defaultValue: String(defaultValue ?? "") });
    }
  }

  public registerList<I extends FormField>(list: FormFields<I>): void {
    this.unregisterList();

    this._list = deepClone(list);

    for(const [key, item] of Object.entries(this._list)) {
      this._addItem(key, item);
    }
  }

  public unregisterList() {
    for(const control of this._controls.values()) {
      control.dispose();
    }
    this._list = null;
    this._controls.clear();
    this._element.replaceChildren();
  }

  /** Read a validated draft without announcing a submission. */
  public readValues(): FormFields | null {
    if(!this._list || !this._element.reportValidity()) return null;
    for(const [key, control] of this._controls) {
      if(control.disabled) continue;
      if(!control.validate()) return null;
      if(control instanceof Input && control.element.type === "number") {
        const value = control.element.valueAsNumber;
        if(!Number.isFinite(value)) return null;
        this._list[key].value = value;
      } else {
        this._list[key].value = control.value;
      }
    }
    return this._list;
  }

  public submit(): FormFields | null {
    const items = this.readValues();
    if(items) this._onSubmit.fire(items);
    return items;
  }

  public get onSubmit() {
    return this._onSubmit.event;
  }

  public override dispose() {
    if(this._isDisposed) return;
    this.unregisterList();

    super.dispose();
  }
}
