import { Emitter, type Event } from "@motive/core";
import { Component, type ComponentLike, type IComponent } from "../ui";

import "./control.css";

export interface FormControlOptions {
  disabled?: boolean
  readOnly?: boolean
  id?: string
}

export type FieldSize = "small" | "medium" | "large";

export interface FieldOptions extends FormControlOptions {
  size?: FieldSize
  width?: number
  height?: number
  placeholder?: string
  defaultValue?: string
  ariaLabel?: string
}

export function configureField(root: HTMLElement, options: FieldOptions, control = root) {
  root.dataset.size = options.size ?? "medium";
  if(options.width) root.style.width = `${options.width}px`;
  if(options.height) root.style.height = `${options.height}px`;
  if(options.ariaLabel) control.setAttribute("aria-label", options.ariaLabel);
}

const controlDefaultOptions: FormControlOptions = {
  disabled: false,
  readOnly: false
};

export interface IFormControl<V> extends IComponent {
  /** Assignment and reset are silent. onDidChange reports user commits. */
  value: V
  disabled: boolean
  readOnly: boolean
  id?: string

  focus(): void
  validate(): boolean
  reset(): void

  onDidChange: Event<V>
}

export abstract class FormControl<V, O, E extends HTMLElement = HTMLElement> extends Component<E, FormControlOptions & O> implements IFormControl<V> {
  // events
  protected _onDidChange = new Emitter<V>();

  public abstract value: V;
  public abstract disabled: boolean;
  public abstract readOnly: boolean;

  protected constructor(element: E, target: ComponentLike, defaultOptions: O, _options: FormControlOptions & O) {
    super(element, target, { ...controlDefaultOptions, ...defaultOptions }, _options);

    if(this._options.id) this._element.id = this._options.id;

    this._register(this._onDidChange);
  }

  public get id() {
    return this._options.id;
  }

  public focus() {
    this._element.focus();
  }

  public validate() {
    return true;
  }

  public abstract reset(): void;

  public get onDidChange() {
    return this._onDidChange.event;
  }
}
