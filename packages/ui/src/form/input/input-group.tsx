import type { Listener } from "@motive/core";

import { createElement as createLucide, type IconNode } from "lucide";

import { Button, type ButtonOptions } from "../../button/button";
import { Component, type ComponentLike, type IComponent, listen } from "../../ui";
import { configureField } from "../control";
import { Input, type InputOptions } from "./input";

import "./input-group.css";

export type InputGroupPosition = "start" | "end";
export type InputGroupButtonOptions = Pick<
  ButtonOptions,
  | "icon" | "text" | "color" | "ariaLabel" | "id"
  | "tooltip" | "tooltipPosition" | "disabled" | "loading"
> & { variant?: "ghost" };

export type InputGroupButton = Omit<Button, "variant" | "dispose">;

export interface IInputGroup extends IComponent {
  readonly input: Input
  id?: string
  disabled: boolean
  readOnly: boolean

  addIcon(icon: IconNode, position?: InputGroupPosition): void
  addButton(
    options: InputGroupButtonOptions,
    onClick?: Listener<MouseEvent>,
    position?: InputGroupPosition
  ): InputGroupButton

  focus(): void
  validate(): boolean
  reset(): void
}

/** The input owns the field value, label and events. The group owns its inline actions. */
export class InputGroup extends Component<HTMLDivElement, InputOptions> implements IInputGroup {
  public readonly input: Input;
  private readonly _buttons = new Map<Button, boolean | undefined>();

  public constructor(target: ComponentLike, options: InputOptions = {}) {
    super(
      <div className="input-group"/> as HTMLDivElement,
      target,
      {},
      options
    );
    const { width, height, ...field } = options;

    this.input = this._register(new Input(this, field));
    configureField(this._element, { size: options.size, width, height });
    this._register(listen(this._element, "mousedown", (event) => {
      if(event.button !== 0 || event.target === this.input.element) return;
      // Clicking the padding, a decoration or a button should not commit a pending edit on blur.
      event.preventDefault();
      this.focus();
    }));
  }

  public addIcon(icon: IconNode, position: InputGroupPosition = "start") {
    const element = (
      <span className="input-group-icon" aria-hidden="true">
        {createLucide(icon)}
      </span>
    ) as HTMLSpanElement;
    this._element.insertBefore(element, position === "start" ? this.input.element : null);
  }

  public addButton(
    options: InputGroupButtonOptions,
    onClick?: Listener<MouseEvent>,
    position: InputGroupPosition = "end"
  ): InputGroupButton {
    const button = this._register(new Button(this, {
      ...options,
      size: this._options.size ?? "medium",
      variant: "ghost"
    }));

    if(position === "start") this._element.insertBefore(button.element, this.input.element);
    if(onClick) this._register(button.onClick(onClick));

    this._buttons.set(button, undefined);
    this._syncButton(button);
    return button;
  }

  private _syncButton(button: Button) {
    const previous = this._buttons.get(button);
    if(this.disabled || this.readOnly) {
      if(previous === undefined) this._buttons.set(button, button.disabled);
      button.disabled = true;
    } else if(previous !== undefined) {
      button.disabled = previous;
      this._buttons.set(button, undefined);
    }
  }

  protected _syncButtons() {
    for(const button of this._buttons.keys()) {
      this._syncButton(button);
    }
  }

  public get id() {
    return this.input.id;
  }

  public get disabled() {
    return this.input.disabled;
  }

  public set disabled(value: boolean) {
    this.input.disabled = value;
    this._syncButtons();
  }

  public get readOnly() {
    return this.input.readOnly;
  }

  public set readOnly(value: boolean) {
    this.input.readOnly = value;
    this._syncButtons();
  }

  public focus() {
    this.input.focus();
  }

  public validate() {
    return this.input.validate();
  }

  public reset() {
    this.input.reset();
  }
}
