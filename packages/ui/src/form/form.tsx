import type {
  FormFields,
  FormValidationMessages,
  FormValue,
  FormValues
} from "./form-field";

import { Emitter, type Event } from "@motive/core";

import { Component, type ComponentLike, type IComponent, listen } from "../ui";
import { FormItem } from "./form-item";
import { createFormGroup, type FormGroupOptions } from "./form-group";

import "./form.css";

export type {
  FormField,
  FormFields,
  FormValidationMessages,
  FormValue,
  FormValues
} from "./form-field";
export type { FormGroupOptions };

export interface FormOptions {
  id?: string
  layout?: "auto" | "horizontal" | "vertical"
  /** Each field appears once. Fields omitted from all groups follow in declaration order. */
  groups?: readonly FormGroupOptions[]
  messages?: FormValidationMessages
}

type RawValues<T> = { [K in keyof T]?: T[K] | null };

export interface FormChange {
  key: string
  value: FormValue
}

export interface IForm<T extends FormValues<keyof T> = FormValues> extends IComponent {
  id?: string
  readonly dirty: boolean

  registerList<V extends T>(fields: FormFields<NoInfer<V>>, values: V): void
  unregisterList(): void
  getValues(): RawValues<T>
  setValues(values: Partial<T>): void
  reset(): void
  focus(key: keyof T & string): void
  validate(): boolean
  readValues(): T | null
  submit(): T | null

  /** User changes only. Registering, resetting and assigning values are silent. */
  onDidChange: Event<FormChange>
  onSubmit: Event<T>
}

export class Form<T extends FormValues<keyof T> = FormValues> extends Component<HTMLFormElement, FormOptions> implements IForm<T> {
  private readonly _onDidChange = this._register(new Emitter<FormChange>());
  private readonly _onSubmit = this._register(new Emitter<T>());
  private _registered = false;
  private readonly _items = new Map<string, FormItem>();

  public constructor(target: ComponentLike, options?: FormOptions) {
    super(<form className="form" noValidate/> as HTMLFormElement, target, {}, options);

    if(this._options.id) this._element.id = this._options.id;
    this._element.dataset.layout = this._options.layout ?? "auto";

    this._register(listen(this._element, "submit", (event) => {
      event.preventDefault();
      this.submit();
    }));
  }

  public get id() {
    return this._options.id;
  }

  public registerList<V extends T>(fields: FormFields<NoInfer<V>>, values: V): void {
    this.unregisterList();

    // Register in visual order so the first invalid field is also the first one on screen.
    const remaining = new Set(Object.keys(fields));
    const messages = this._options.messages ?? {};
    const addItem = (key: string) => {
      remaining.delete(key);
      const item = new FormItem(key, fields[key], values[key], messages);

      // The control releases this subscription when its item is unregistered.
      item.control.onDidChange((value: FormValue) => {
        this._onDidChange.fire({ key, value });
      });

      this._items.set(key, item);
      return item.element;
    };

    for(const group of this._options.groups ?? []) {
      const items: HTMLElement[] = [];
      for(const key of group.fields) {
        if(remaining.has(key)) items.push(addItem(key));
      }
      if(items.length) this._element.appendChild(createFormGroup(group.title, items));
    }

    for(const key of remaining) {
      this._element.appendChild(addItem(key));
    }
    this._registered = true;
  }

  public unregisterList() {
    for(const item of this._items.values()) {
      item.dispose();
    }
    this._registered = false;
    this._items.clear();
    this._element.replaceChildren();
  }

  /** Compare with the values shown at registration, including unsaved edits. */
  public get dirty() {
    for(const item of this._items.values()) {
      if(item.value !== item.initialValue) return true;
    }
    return false;
  }

  /** Read unvalidated values. An empty or unfinished number is represented by null. */
  public getValues(): RawValues<T> {
    const entries = Array.from(this._items, ([key, item]) => [key, item.value]);
    return Object.fromEntries(entries) as RawValues<T>;
  }

  /** Patch registered fields silently without changing the reset baseline. */
  public setValues(values: Partial<T>) {
    for(const key in values) {
      if(!Object.hasOwn(values, key)) continue;
      const item = this._items.get(key);
      if(item) item.value = values[key];
    }
  }

  public reset() {
    for(const item of this._items.values()) {
      item.reset();
    }
  }

  public focus(key: keyof T & string) {
    this._items.get(key)?.focus();
  }

  public validate(): boolean {
    if(!this._registered) return false;
    let firstInvalid: FormItem | undefined;
    for(const item of this._items.values()) {
      if(!item.validate()) firstInvalid ??= item;
    }
    firstInvalid?.focus();
    return !firstInvalid;
  }

  /** Return a validated snapshot without announcing a submission. */
  public readValues(): T | null {
    if(!this.validate()) return null;

    const entries = Array.from(this._items, ([key, item]) => {
      const value = item.control.disabled ? item.initialValue : item.value;
      return [key, value];
    });
    return Object.fromEntries(entries) as T;
  }

  public submit(): T | null {
    const values = this.readValues();
    if(values) this._onSubmit.fire(values);
    return values;
  }

  public get onDidChange() {
    return this._onDidChange.event;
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
