import type { HoverWidget, HoverWidgetPosition } from "../hoverWidget/hover-widget";

import { type ComponentLike, listen } from "../ui";
import { FormControl, type FormControlOptions } from "../form/control";
import { hoverProvider } from "../hoverWidget/hover-provider";

import "./toggle.css";

export interface ToggleOptions extends FormControlOptions {
  defaultValue?: boolean
  tooltip?: string
  tooltipPosition?: HoverWidgetPosition
}

const defaultOptions: ToggleOptions = {
  defaultValue: false,
  tooltipPosition: "bottom-right"
};

export class Toggle extends FormControl<boolean, ToggleOptions, HTMLButtonElement> {
  private _tooltipWidget: HoverWidget | null = null;
  private _value = false;

  public constructor(target: ComponentLike, _options?: ToggleOptions) {
    super(
      (
        <button type="button" className="toggle" role="switch">
          <span className="toggle-bar"/>
          <span className="toggle-knob"/>
        </button>
      ) as HTMLButtonElement,
      target,
      defaultOptions,
      _options
    );

    this.disabled = this._options.disabled;
    this.readOnly = this._options.readOnly;
    this.reset();
    this._register(listen(this._element, "click", () => {
      if(this.disabled || this.readOnly) return;
      this.value = !this.value;
      this._onDidChange.fire(this.value);
    }));

    if(this._options.tooltip) {
      this._element.setAttribute("aria-label", this._options.tooltip);
      this._register(this.onHover(() => {
        const rect = this._element.getBoundingClientRect();

        this._tooltipWidget = hoverProvider.createTextHoverWidget(this._options.tooltip, {
          x: rect.left,
          y: rect.top + rect.height,
        }, this._options.tooltipPosition);
      }));
      this._register(this.onUnhover(() => {
        if(this._tooltipWidget) hoverProvider.hide(this._tooltipWidget);
        this._tooltipWidget = null;
      }));
    }
  }

  public get value() {
    return this._value;
  }

  public set value(value: boolean) {
    this._value = value;
    this._element.classList.toggle("toggle-active", value);
    this._element.setAttribute("aria-checked", String(value));
  }

  public get isActive() {
    return this.value;
  }

  public reset() {
    this.value = this._options.defaultValue;
  }

  public set disabled(disabled: boolean) {
    this._element.classList.toggle("toggle-disabled", disabled);
    this._element.disabled = disabled;
  }

  public get disabled() {
    return this._element.disabled;
  }

  public get readOnly() {
    return this._options.readOnly;
  }

  public set readOnly(value: boolean) {
    this._options.readOnly = value;
    this._element.setAttribute("aria-readonly", String(value));
  }

  public setTooltip(text: string) {
    this._options.tooltip = text;
    this._element.setAttribute("aria-label", text);
    if(this._tooltipWidget) this._tooltipWidget.text = text;
  }

  public override dispose() {
    super.dispose();

    if(this._tooltipWidget) hoverProvider.hide(this._tooltipWidget);
    this._tooltipWidget = null;
  }
}
