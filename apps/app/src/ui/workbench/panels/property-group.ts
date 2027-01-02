import { Emitter, type Event } from "@motive/core";

import {
  type ComponentLike,
  Drawer,
  Form,
  type FormFields,
  type FormValues,
  type IComponent,
  listen
} from "@motive/ui";
import { $ } from "@/common/i18n";
import { formMessages } from "@/ui/modal/form-messages";

function formatNumber(input: HTMLInputElement) {
  const number = input.valueAsNumber;
  if(!Number.isFinite(number)) return;

  // A small but valid dimension must not turn into an invalid zero.
  const small = number !== 0 && Math.abs(number) < .0005;
  const value = small ? number.toExponential(3) : number.toFixed(3);
  if(input.value !== value) input.value = value;
}

interface IPropertyGroup<T extends FormValues<keyof T>> extends IComponent<HTMLDetailsElement> {
  setFields(fields: FormFields<T>, values: T): void
  setValues(values: Partial<T>): void
  setLocked(locked: boolean, title?: string): void
  onSubmit: Event<T>
}

/** Commit completed values only. Programmatic updates never submit the form. */
export class PropertyGroup<T extends FormValues<keyof T>> extends Drawer implements IPropertyGroup<T> {
  private readonly _onSubmit = this._register(new Emitter<T>());
  private readonly _form: Form<T>;
  private _numbers: HTMLInputElement[];
  private _values: T;
  private readonly _fields = document.createElement("fieldset");

  public constructor(
    target: ComponentLike,
    title: string,
    fields: FormFields<T>,
    values: T
  ) {
    super(target, { title });

    // UI

    this.content.append(this._fields);
    this._form = this._register(new Form<T>(this._fields, {
      messages: formMessages
    }));
    this.setFields(fields, values);

    // Event Listeners

    this._register(this._form.onDidChange(({ key }) => {
      if(this._fields.disabled) return;
      const next = this._form.readValues();
      if(!next) return;

      // Untouched components must keep their full precision.
      for(const other in next) {
        if(other !== key) next[other] = this._values[other];
      }
      this._onSubmit.fire(next);
    }));
    this._register(listen(this._form.element, "change", (event) => {
      const input = event.target;
      if(!(input instanceof HTMLInputElement)) return;

      // NumberInput skips invalid edits and equivalent values such as 9.8 and 9.800.
      if(!input.validity.valid || !input.value) {
        this._form.validate();
      } else if(input.type === "number" && !input.hasAttribute("aria-invalid")) {
        formatNumber(input);
      }
    }));
    this._register(listen(this._form.element, "keydown", (event) => {
      if(event.isComposing || event.key !== "Enter") return;
      if(!(event.target instanceof HTMLInputElement)) return;
      event.preventDefault();
      event.target.blur();
    }));
  }

  public setFields(fields: FormFields<T>, values: T) {
    this._form.registerList(fields, values);
    this._values = values;
    const numbers = this._fields.querySelectorAll<HTMLInputElement>('input[type="number"]');
    this._numbers = Array.from(numbers);
    this.setValues(values);
  }

  public setValues(values: Partial<T>) {
    this._values = { ...this._values, ...values };
    this._form.setValues(values);
    for(const input of this._numbers) {
      formatNumber(input);
    }
  }

  public setLocked(locked: boolean, title = $("workbench.read-only")) {
    this._fields.disabled = locked;
    if(locked) {
      this._fields.title = title;
    } else {
      this._fields.removeAttribute("title");
    }
  }

  public get onSubmit() {
    return this._onSubmit.event;
  }
}
