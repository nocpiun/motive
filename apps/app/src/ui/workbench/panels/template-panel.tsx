import type { IDocumentActions } from "../document-actions";

import { LayoutTemplate, Plus } from "lucide";

import { Button, Component, type ComponentLike, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";

import { openMenu } from "../menu";
import { ListRow } from "./list-row";

interface ITemplatePanel extends IComponent {
  readonly header: HTMLHeadingElement
}

export class TemplatePanel extends Component<HTMLElement> implements ITemplatePanel {
  public readonly header = <h2>{$("workbench.templates")}</h2> as HTMLHeadingElement;
  private readonly _list = <ul className="tree wb-list"/> as HTMLUListElement;
  private readonly _rows = new Map<number, ListRow>();

  public constructor(target: ComponentLike, private readonly _actions: IDocumentActions) {
    super(<section className="wb-panel wb-templates"/> as HTMLElement, target, {});

    // UI

    this._element.append(this.header, <div className="wb-content">{this._list}</div>);
    const create = this._register(new Button(this.header, {
      icon: Plus,
      ariaLabel: $("workbench.new-template"),
      tooltip: $("workbench.new-template"),
      tooltipPosition: "top-left",
      size: "small",
      variant: "ghost"
    }));
    this._sync();

    // Event Listeners

    this._register(create.onClick(() => {
      openMenu(create.element, _actions.templateMenu());
    }));
    this._register(_actions.scenes.onDidChange((change) => {
      if(change === "catalog" || change === "active") this._sync();
    }));
  }

  private _sync() {
    const { scenes } = this._actions;
    for(const [id, row] of this._rows) {
      if(scenes.get(id)) continue;
      row.dispose();
      this._rows.delete(id);
    }

    for(const scene of scenes.templates) {
      let row = this._rows.get(scene.id);
      if(!row) {
        row = new ListRow(this._list, {
          icon: LayoutTemplate,
          open: () => this._actions.open(scene),
          menu: () => this._actions.menu(scene)
        });
        this._rows.set(scene.id, row);
      }
      const note = scene.readOnly ? $("workbench.read-only") : "";
      row.update(scene.name, scenes.active === scene, note);
      row.button.toggleAttribute("data-dirty", scenes.isDirty(scene));
    }
  }

  public override dispose() {
    for(const row of this._rows.values()) {
      row.dispose();
    }
    this._rows.clear();
    super.dispose();
  }
}
