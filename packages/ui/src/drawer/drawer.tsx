import { ChevronDown, createElement as createLucide } from "lucide";

import { Component, type ComponentLike, type IComponent } from "../ui";

import "./drawer.css";

export interface DrawerOptions {
  title: string
  expanded?: boolean
}

interface IDrawer extends IComponent<HTMLDetailsElement> {
  readonly content: HTMLDivElement
  expanded: boolean
}

export class Drawer extends Component<HTMLDetailsElement, DrawerOptions> implements IDrawer {
  public readonly content = <div className="drawer-content"/> as HTMLDivElement;

  public constructor(target: ComponentLike, options: DrawerOptions) {
    const arrow = createLucide(ChevronDown);
    arrow.setAttribute("aria-hidden", "true");

    super(
      <details className="drawer" open={options.expanded ?? true}>
        <summary>
          {arrow}
          {options.title}
        </summary>
      </details> as HTMLDetailsElement,
      target,
      options
    );

    this._element.append(this.content);
  }

  public get expanded() {
    return this._element.open;
  }

  public set expanded(value: boolean) {
    this._element.open = value;
  }
}
