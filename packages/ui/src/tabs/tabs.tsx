import { Emitter, type Event } from "@motive/core";

import { Component, type ComponentLike, type IComponent, listen } from "../ui";
import { Tab, type TabOptions } from "./tab";

import "./tabs.css";

export interface TabsOptions {
  ariaLabel: string
}

interface ITabs<T extends string> extends IComponent<HTMLDivElement> {
  get value(): T | undefined
  set value(value: T)

  addTab(options: TabOptions<T>): Tab<T>

  onDidChange: Event<T>
}

/** Horizontal tab list with automatic activation and a single keyboard tab stop. */
export class Tabs<T extends string = string> extends Component<HTMLDivElement, TabsOptions> implements ITabs<T> {
  private readonly _tabs = new Map<T, Tab<T>>();
  private readonly _onDidChange = this._register(new Emitter<T>());
  private _current?: Tab<T>;

  public constructor(target: ComponentLike, options: TabsOptions) {
    super(
      <div className="tabs" role="tablist" aria-label={options.ariaLabel}/> as HTMLDivElement,
      target,
      options
    );
  }

  public addTab(options: TabOptions<T>) {
    if(this._tabs.has(options.value)) throw new Error("Duplicate tab value "+ options.value);

    const tab = this._register(new Tab(this, options));
    this._tabs.set(tab.value, tab);
    this._register(listen(tab.element, "click", () => this._activate(tab)));
    this._register(listen(tab.element, "keydown", (event) => {
      this._navigate(event, tab);
    }));

    if(!this._current) this.value = tab.value;
    return tab;
  }

  public get value() {
    return this._current?.value;
  }

  /** Restoring a saved selection does not emit a user change. */
  public set value(value: T) {
    const tab = this._tabs.get(value);
    if(!tab || tab.element.disabled || this._current === tab) return;
    if(this._current) this._current.selected = false;
    this._current = tab;
    tab.selected = true;
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }

  private _activate(tab: Tab<T>) {
    if(tab.element.disabled || tab.selected) return;
    this.value = tab.value;
    this._onDidChange.fire(tab.value);
  }

  private _navigate(event: KeyboardEvent, tab: Tab<T>) {
    if(event.altKey || event.ctrlKey || event.metaKey) return;
    const enabled = [...this._tabs.values()].filter((item) => !item.element.disabled);
    const index = enabled.indexOf(tab);
    if(index < 0) return;

    let next: number;
    switch(event.key) {
      case "ArrowLeft":
        next = (index + enabled.length - 1) % enabled.length;
        break;
      case "ArrowRight":
        next = (index + 1) % enabled.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = enabled.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    enabled[next].element.focus();
    this._activate(enabled[next]);
  }
}
