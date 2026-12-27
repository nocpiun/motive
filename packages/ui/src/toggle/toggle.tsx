import type { HoverWidget, HoverWidgetPosition } from "../hover-widget/hover-widget";

import { type ComponentLike, listen } from "../ui";
import { FormControl, type FormControlOptions, type IFormControl } from "../form/control";
import { hoverProvider } from "../hover-widget/hover-provider";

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

interface IToggle extends IFormControl<boolean> {
  readonly isActive: boolean

  setTooltip(text: string): void
}

export class Toggle extends FormControl<boolean, ToggleOptions, HTMLButtonElement> implements IToggle {
  private _tooltipWidget: HoverWidget | null = null;
  private _value = false;

  public constructor(target: ComponentLike, _options?: ToggleOptions) {
    const checked = _options?.defaultValue ?? defaultOptions.defaultValue;

    super(
      (
        <button
          type="button"
          className="toggle"
          role="switch"
          aria-checked={checked ? "true" : "false"}>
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

    if(this._options.tooltip) this.setTooltip(this._options.tooltip);
    this._register(this.onHover(() => this._showTooltip()));
    this._register(this.onUnhover(() => this._hideTooltip()));
    this._register({ dispose: () => this._hideTooltip() });
  }

  private _showTooltip() {
    const { tooltip, tooltipPosition } = this._options;
    if(!tooltip || this._tooltipWidget?.element) return;

    const rect = this._element.getBoundingClientRect();
    this._tooltipWidget = hoverProvider.createTextHoverWidget(tooltip, {
      x: rect.left,
      y: tooltipPosition.startsWith("top") ? rect.top : rect.bottom
    }, tooltipPosition);
  }

  private _hideTooltip() {
    if(this._tooltipWidget) hoverProvider.hide(this._tooltipWidget);
    this._tooltipWidget = null;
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
    if(!text) {
      this._element.removeAttribute("aria-label");
      this._hideTooltip();
      return;
    }

    this._element.setAttribute("aria-label", text);
    if(this._tooltipWidget?.element) this._tooltipWidget.text = text;
  }
}
