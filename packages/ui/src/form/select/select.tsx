import { ChevronDown, createElement as createLucide } from "lucide";

import { type ComponentLike, listen } from "../../ui";
import { configureField, type FieldOptions, FormControl, type IFormControl } from "../control";

import "./select.css";

export interface Selection {
  value: string
  text: string
}

export interface SelectOptions extends FieldOptions {
  selections: Selection[]
}

export interface ISelect extends IFormControl<string | null> {
  selections: Selection[]
  select(value: string | null): void
  openList(): void
  closeList(): void
}

let nextSelectId = 0;

export class Select extends FormControl<string | null, SelectOptions, HTMLDivElement> implements ISelect {
  public readonly selections: Selection[];
  private readonly _trigger: HTMLButtonElement;
  private readonly _label: HTMLSpanElement;
  private readonly _items: HTMLButtonElement[];
  private _selectedIndex = -1;
  private _activeIndex = -1;

  public constructor(target: ComponentLike, options: SelectOptions) {
    if(!options.selections.length) throw new Error("Cannot create an empty select component.");

    const id = `mt-select-${++nextSelectId}`;
    const label = <span className="select-button-label"/> as HTMLSpanElement;
    const trigger = (
      <button
        type="button"
        className="select-button"
        role="combobox"
        id={id}
        aria-expanded="false"
        aria-controls={`${id}-list`}
        aria-haspopup="listbox"
      >
        {label}
        <span className="icon-wrapper" aria-hidden="true">
          {createLucide(ChevronDown)}
        </span>
      </button>
    ) as HTMLButtonElement;

    const list = (
      <div
        className="select-list"
        role="listbox"
        id={`${id}-list`}
        aria-labelledby={id}
      />
    ) as HTMLDivElement;

    super(
      <div className="select">{trigger}{list}</div> as HTMLDivElement,
      target,
      { selections: [], placeholder: "" },
      options
    );

    this._trigger = trigger;
    this._label = label;
    this.selections = options.selections.map((selection) => ({ ...selection }));
    this._items = this._createOptions(list);

    configureField(this._element, this._options, trigger);
    this.reset();
    this.disabled = this._options.disabled;
    this.readOnly = this._options.readOnly;

    this._initListeners(list);
  }

  private _createOptions(list: HTMLDivElement) {
    return this.selections.map(({ value, text }, index) => {
      const option = (
        <button
          type="button"
          role="option"
          tabIndex={-1}
          id={`${this._trigger.id}-option-${index}`}
          aria-selected="false"
        >
          {text}
        </button>
      ) as HTMLButtonElement;

      list.appendChild(
        <div
          className="select-list-item"
          role="presentation"
          data-value={value}
          data-index={index}
        >
          {option}
        </div>
      );
      return option;
    });
  }

  private _initListeners(list: HTMLDivElement) {
    const trigger = this._trigger;
    this._register(listen(trigger, "click", () => {
      if(this._isOpened) {
        this.closeList();
      } else {
        this.openList();
      }
    }));
    this._register(listen(trigger, "keydown", (event) => this._onKeyDown(event)));
    this._register(listen(trigger, "blur", () => this.closeList()));

    // The trigger keeps DOM focus while the active option changes.
    this._register(listen(list, "mousedown", (event) => event.preventDefault()));
    this._register(listen(list, "pointermove", (event) => {
      const option = (event.target as Element).closest<HTMLElement>("[data-index]");
      if(option && this._isOpened) this._highlight(Number(option.dataset.index), false);
    }));
    this._register(listen(list, "click", (event) => {
      const option = (event.target as Element).closest<HTMLElement>("[data-value]");
      if(option && this._isOpened) this._confirm(option.dataset.value);
    }));
  }

  private get _isOpened() {
    return this._element.classList.contains("opened");
  }

  public set value(value: string | null) {
    const index = this.selections.findIndex((item) => item.value === value);
    if(value !== null && index < 0) throw new Error(`Cannot find the selection "${value}".`);

    this._items[this._selectedIndex]?.setAttribute("aria-selected", "false");
    this._selectedIndex = index;
    this._items[index]?.setAttribute("aria-selected", "true");
    this._trigger.toggleAttribute("data-placeholder", index < 0);
    this._label.textContent = this.selections[index]?.text ?? this._options.placeholder;
    if(this._isOpened) this._highlight(Math.max(0, index));
  }

  public get value() {
    return this.selections[this._selectedIndex]?.value ?? null;
  }

  public set disabled(disabled: boolean) {
    if(disabled) this.closeList();
    this._element.classList.toggle("select-disabled", disabled);
    this._trigger.disabled = disabled;
  }

  public get disabled() {
    return this._trigger.disabled;
  }

  public set readOnly(readOnly: boolean) {
    if(readOnly) this.closeList();
    this._options.readOnly = readOnly;
    this._trigger.setAttribute("aria-readonly", String(readOnly));
  }

  public get readOnly() {
    return this._options.readOnly;
  }

  public override focus() {
    this._trigger.focus();
  }

  public select(value: string | null) {
    if(this.disabled || this.readOnly) return;
    const previous = this.value;
    if(value === null && !this._options.placeholder) {
      this.reset();
    } else {
      this.value = value;
    }

    if(this.value !== previous) this._onDidChange.fire(this.value);
  }

  private _confirm(value: string) {
    this.closeList();
    this.focus();
    this.select(value);
  }

  private _highlight(index: number, scroll = true) {
    if(index === this._activeIndex) return;
    this._items[this._activeIndex]?.removeAttribute("data-active");
    this._activeIndex = index;
    const option = this._items[index];
    option.setAttribute("data-active", "");
    this._trigger.setAttribute("aria-activedescendant", option.id);
    if(scroll) option.scrollIntoView?.({ block: "nearest" });
  }

  private _onKeyDown(event: KeyboardEvent) {
    if(this.disabled || this.readOnly) return;
    if(event.isComposing || event.ctrlKey || event.metaKey) return;
    const last = this._items.length - 1;
    switch(event.key) {
      case "Tab":
        this.closeList();
        return;
      case "Escape":
        if(!this._isOpened) return;
        event.stopPropagation();
        this.closeList();
        break;
      case "Enter":
      case " ":
        if(this._isOpened) {
          this._confirm(this.selections[this._activeIndex].value);
        } else {
          this.openList();
        }
        break;
      case "ArrowDown":
      case "ArrowUp":
        if(!this._isOpened) {
          this.openList();
          if(this._selectedIndex < 0 && event.key === "ArrowUp") this._highlight(last);
        } else {
          const next = this._activeIndex + (event.key === "ArrowDown" ? 1 : -1);
          this._highlight(Math.max(0, Math.min(next, last)));
        }
        break;
      case "Home":
      case "End":
        this.openList();
        this._highlight(event.key === "Home" ? 0 : last);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  public openList() {
    if(this._isOpened || this.disabled || this.readOnly) return;
    this.focus();
    this._element.classList.add("opened");
    this._trigger.setAttribute("aria-expanded", "true");
    this._highlight(Math.max(0, this._selectedIndex));
  }

  public closeList() {
    if(!this._isOpened) return;
    this._element.classList.remove("opened");
    this._trigger.setAttribute("aria-expanded", "false");
    this._trigger.removeAttribute("aria-activedescendant");
    this._items[this._activeIndex].removeAttribute("data-active");
    this._activeIndex = -1;
  }

  public reset() {
    const fallback = this._options.placeholder ? null : this.selections[0].value;
    this.value = this._options.defaultValue ?? fallback;
  }
}
