import { Emitter, type Event, type Listener } from "@motive/core";

import { Component, type ComponentLike, type IComponent } from "../ui";
import { Switcher, type SwitcherOptions } from "../switcher/switcher";
import { Button, type ButtonOptions } from "./button";

import "./button.css";

export type ButtonGroupOptions = Pick<
  ButtonOptions,
  "color" | "variant" | "size" | "width" | "height" | "disabled"
>;

interface IButtonGroup extends IComponent {
  /**
   * Add a new button to the button group
   *
   * @param options The options of the new button
   * @param onClick The `onClick` listener of the new button
   */
  addButton(options: ButtonOptions, onClick?: Listener<MouseEvent>): Button
  /**
   * Add a new switcher to the button group
   *
   * @param options The options of the new switcher
   * @param onDidChange The `onDidChange` listener of the new switcher
   */
  addSwitcher(options: SwitcherOptions, onDidChange?: Listener<boolean>): Switcher

  onDidAdd: Event<Button>
}

export class ButtonGroup extends Component<HTMLDivElement, ButtonGroupOptions> implements IButtonGroup {
  private readonly _onDidAdd = this._register(new Emitter<Button>());

  public constructor(target: ComponentLike, _options?: ButtonGroupOptions) {
    super(
      <div className="button-group"/> as HTMLDivElement,
      target,
      {},
      _options
    );
  }

  private _memberOptions<T extends ButtonOptions>(options: T) {
    return {
      ...options,
      ...this._options,
      disabled: this._options.disabled || options.disabled || false
    };
  }

  public addButton(options: ButtonOptions, onClick?: Listener<MouseEvent>) {
    const button = new Button(this, this._memberOptions(options));
    button.element.classList.add("grouped");

    if(onClick) this._register(button.onClick(onClick));

    this._register(button);
    this._onDidAdd.fire(button);
    return button;
  }

  public addSwitcher(options: SwitcherOptions, onDidChange?: Listener<boolean>) {
    const switcher = new Switcher(this, this._memberOptions(options));
    switcher.element.classList.add("grouped");

    if(onDidChange) this._register(switcher.onDidChange(onDidChange));

    this._register(switcher);
    this._onDidAdd.fire(switcher);
    return switcher;
  }

  public get onDidAdd() {
    return this._onDidAdd.event;
  }
}
