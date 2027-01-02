import type { Scene } from "@/simulator/scene/scene";
import type { IDocumentActions } from "../document-actions";

import { Layers, LayoutTemplate, Minus } from "lucide";

import {
  Component,
  type ComponentLike,
  type IComponent,
  Tree,
  type TreeItem
} from "@motive/ui";
import { $ } from "@/common/i18n";

import { environmentFields } from "./environment-fields";
import { ListRow } from "./list-row";
import { ObjectList } from "./object-list";

interface SceneEntry {
  row: ListRow
  tree: Tree
  objects: ObjectList
}

interface IScenePanel extends IComponent {
  readonly header: HTMLHeadingElement
  readonly currentRow?: HTMLButtonElement
}

export class ScenePanel extends Component<HTMLElement> implements IScenePanel {
  public readonly header = <h2>{$("workbench.scene")}</h2> as HTMLHeadingElement;
  private readonly _entries = new Map<number, SceneEntry>();
  private readonly _list: HTMLUListElement;

  public constructor(target: ComponentLike, private readonly _actions: IDocumentActions) {
    super(<section className="wb-panel"/> as HTMLElement, target, {});

    // UI

    this._list = (
      <ul className="tree wb-list wb-scenes" aria-label={$("workbench.scene")}/>
    ) as HTMLUListElement;
    this._element.append(this.header, <div className="wb-content">{this._list}</div>);
    this._sync();

    // Event Listeners

    this._register(_actions.scenes.onDidChange((change) => {
      if(change === "active" || change === "catalog") {
        this._sync();
      } else if(
        change === "objects"
        || change === "restore"
        || change === "selection"
      ) {
        const { active } = _actions.scenes;
        if(active) this._entries.get(active.id)?.objects.sync();
      }
    }));
  }

  public get currentRow() {
    const { active } = this._actions.scenes;
    if(!active) return;
    const entry = this._entries.get(active.id);
    return entry?.objects.selectedRow ?? entry?.row.button;
  }

  private _sync() {
    const { scenes } = this._actions;
    const { active } = scenes;
    for(const [id, entry] of this._entries) {
      const scene = scenes.get(id);
      if(scene && (!scene.template || scene === active)) continue;
      this._remove(entry);
      this._entries.delete(id);
    }

    const documents = scenes.scenes;
    if(active?.template) documents.push(active);
    for(const scene of documents) {
      const entry = this._entries.get(scene.id) ?? this._createEntry(scene);
      const current = scene === active;
      const dirty = scenes.isDirty(scene);
      const saved = !scene.template && !dirty && scenes.isSaved(scene);
      const note = saved ? $("workbench.saved") : "";
      const { name } = scene;
      entry.tree.element.setAttribute("aria-label", name);
      entry.row.update(name, current, note);
      entry.row.button.toggleAttribute("data-dirty", dirty);
      if(dirty) entry.row.button.title = name + " · " + $("workbench.unsaved");
      entry.tree.element.hidden = !current;
      if(current) entry.objects.sync();
    }
  }

  private _createEntry(scene: Scene): SceneEntry {

    // Document Actions

    const row = new ListRow(this._list, {
      icon: scene.template ? LayoutTemplate : Layers,
      open: () => {
        scene.select(null);
        this._actions.open(scene);
      },
      menu: () => this._actions.menu(scene)
    });

    // Scene Contents

    const environment: TreeItem = {
      label: $("settings.group.environment"),
      expanded: true,
      children: [
        {
          label: $("workbench.gravity-field"),
          icon: environmentFields.gravity.icon
        },
        { label: $("workbench.ground"), icon: Minus },
        {
          label: environmentFields.wallMode.name,
          icon: environmentFields.wallMode.icon
        }
      ]
    };
    const tree = new Tree(row, {
      ariaLabel: scene.name,
      items: [environment]
    });
    const objects = new ObjectList(tree, scene, this._actions.scenes);
    tree.element.prepend(objects.element);

    const entry = { row, tree, objects };
    this._entries.set(scene.id, entry);
    return entry;
  }

  private _remove(entry: SceneEntry) {
    entry.objects.dispose();
    entry.tree.dispose();
    entry.row.dispose();
  }

  public override dispose() {
    for(const entry of this._entries.values()) {
      this._remove(entry);
    }
    this._entries.clear();
    super.dispose();
  }
}
