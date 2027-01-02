import {
  createElement as createLucide,
  Ellipsis,
  type IconNode
} from "lucide";

import {
  Button,
  Component,
  type ComponentLike,
  type ContextMenuItemInfo,
  type IComponent,
  listen
} from "@motive/ui";
import { $ } from "@/common/i18n";

import { openMenu } from "../menu";

interface ListRowOptions {
  icon: IconNode
  open(): void
  menu(): ContextMenuItemInfo[]
}

interface IListRow extends IComponent<HTMLLIElement> {
  readonly button: HTMLButtonElement
  update(name: string, current: boolean, note?: string): void
}

export class ListRow extends Component<HTMLLIElement, ListRowOptions> implements IListRow {
  public readonly button: HTMLButtonElement;
  private readonly _label = <span /> as HTMLSpanElement;
  private readonly _note = <small /> as HTMLElement;
  private readonly _more: Button;

  public constructor(target: ComponentLike, options: ListRowOptions) {
    super(<li /> as HTMLLIElement, target, options);

    // UI

    const icon = createLucide(options.icon);
    icon.setAttribute("aria-hidden", "true");
    this.button = (
      <button type="button" className="tree-row">
        {icon}
        {this._label}
        {this._note}
      </button>
    ) as HTMLButtonElement;

    const row = <div className="wb-list-row">{this.button}</div> as HTMLDivElement;
    this._element.append(row);
    this._more = this._register(new Button(row, {
      icon: Ellipsis,
      size: "small",
      variant: "ghost",
      ariaLabel: $("workbench.more")
    }));

    // Event Listeners

    this._register(listen(this.button, "click", options.open));
    this._register(this._more.onClick(() => {
      openMenu(this._more.element, options.menu());
    }));
    this._register(listen(row, "contextmenu", (event) => {
      event.preventDefault();
      openMenu(this._more.element, options.menu());
    }));
  }

  public update(name: string, current: boolean, note = "") {
    this._label.textContent = name;
    this._note.textContent = note;
    this._note.hidden = !note;
    this.button.title = name;
    this._more.element.setAttribute("aria-label", $("workbench.more") + " " + name);
    if(current) {
      this.button.setAttribute("aria-current", "true");
    } else {
      this.button.removeAttribute("aria-current");
    }
  }
}
