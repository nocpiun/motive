import type { Scene } from "@/simulator/scene/scene";
import type { SceneManager } from "@/simulator/scene/scene-manager";
import type { SceneObject } from "@/simulator/scene/scene-object";

import {
  Box,
  Circle,
  createElement as createLucide,
  Folder
} from "lucide";

import { Component, type ComponentLike, type IComponent, listen } from "@motive/ui";
import { $ } from "@/common/i18n";

interface IObjectList extends IComponent<HTMLLIElement> {
  readonly selectedRow?: HTMLButtonElement
  sync(): void
}

/** Keep row identity while objects move and the active tool changes. */
export class ObjectList extends Component<HTMLLIElement> implements IObjectList {
  private readonly _list = <ul /> as HTMLUListElement;
  private readonly _rows = new Map<string, HTMLButtonElement>();

  public constructor(
    target: ComponentLike,
    private readonly _scene: Scene,
    private readonly _scenes: SceneManager
  ) {
    super(<li /> as HTMLLIElement, target, {});

    // UI

    const header = (
      <div className="tree-row">{createLucide(Folder)}{$("workbench.objects")}</div>
    );
    this._element.append(header, this._list);

    // Event Listeners

    this._register(listen(this._list, "click", (event) => {
      const obj = this._find(event);
      if(!obj) return;
      _scenes.tool = "select";
      _scene.select(obj);
    }));
    this._register(listen(this._list, "dblclick", (event) => {
      const obj = this._find(event);
      if(obj) this._scenes.focus(obj);
    }));
  }

  private _find(event: MouseEvent) {
    const row = (event.target as Element).closest<HTMLElement>("[data-object]");
    if(row) return this._scene.objects.get(row.dataset.object);
  }

  public get selectedRow() {
    const { selected } = this._scene;
    if(selected) return this._rows.get(selected.id);
  }

  public sync() {
    const { objects, selected } = this._scene;
    for(const [id, row] of this._rows) {
      if(objects.has(id)) continue;
      row.parentElement.remove();
      this._rows.delete(id);
    }

    for(const obj of objects.values()) {
      const row = this._rows.get(obj.id) ?? this._createRow(obj);
      const name = obj.name || $("obj."+ obj.type);
      row.querySelector("span").textContent = name;
      row.querySelector("small").textContent = obj.symbol;
      row.title = name + " · " + obj.id;
      if(obj === selected) {
        row.setAttribute("aria-current", "true");
      } else {
        row.removeAttribute("aria-current");
      }
    }
  }

  private _createRow(obj: SceneObject) {
    const icon = createLucide(obj.type === "ball" ? Circle : Box);
    const button = (
      <button type="button" className="tree-row" data-object={obj.id}>
        {icon}
        <span />
        <small />
      </button>
    ) as HTMLButtonElement;
    this._list.append(<li>{button}</li>);
    this._rows.set(obj.id, button);
    return button;
  }
}
