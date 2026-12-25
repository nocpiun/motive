import { createElement as createLucide, type IconNode } from "lucide";

import { Component, type ComponentLike, type IComponent } from "../ui";

export interface TabOptions<T extends string = string> {
  value: T
  label: string
  panel: HTMLElement
  icon?: IconNode
  iconOnly?: boolean
  disabled?: boolean
}

interface ITab<T extends string> extends IComponent<HTMLButtonElement> {
  readonly value: T
  selected: boolean
}

let nextId = 0;

export class Tab<T extends string = string> extends Component<HTMLButtonElement, TabOptions<T>> implements ITab<T> {
  public constructor(target: ComponentLike, options: TabOptions<T>) {
    const {
      panel,
      icon,
      iconOnly,
      label,
      disabled
    } = options;
    const id = "mt-tab-"+ ++nextId;
    const button = (
      <button type="button" className="tab" role="tab" id={id}/>
    ) as HTMLButtonElement;

    super(button, target, options);

    button.disabled = !!disabled;
    if(icon) {
      const svg = createLucide(icon);
      svg.setAttribute("aria-hidden", "true");
      button.append(svg);
    }

    if(iconOnly && icon) {
      button.setAttribute("aria-label", label);
      button.title = label;
    } else {
      button.append(label);
    }

    this._connectPanel(panel, id);
  }

  private _connectPanel(panel: HTMLElement, id: string) {
    // The caller owns the panel. Keep it mounted and restore its attributes on disposal.
    const attributes = ["id", "role", "aria-labelledby", "hidden"] as const;
    const previous = attributes.map((name) => panel.getAttribute(name));
    panel.id ||= id + "-panel";
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", id);
    this._element.setAttribute("aria-controls", panel.id);
    this.selected = false;

    this._register({
      dispose: () => {
        attributes.forEach((name, index) => {
          const value = previous[index];
          if(value === null) {
            panel.removeAttribute(name);
          } else {
            panel.setAttribute(name, value);
          }
        });
      }
    });
  }

  public get value() {
    return this._options.value;
  }

  public get selected() {
    return this._element.getAttribute("aria-selected") === "true";
  }

  public set selected(selected: boolean) {
    this._element.tabIndex = selected ? 0 : -1;
    this._element.setAttribute("aria-selected", String(selected));
    this._options.panel.hidden = !selected;
  }
}
