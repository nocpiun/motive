import { createElement as createLucide, Folder, Layers, Minus } from "lucide";

import { Emitter, type Event } from "@motive/core";
import {
  Component,
  type ComponentLike,
  type IComponent,
  listen,
  Tree,
  type TreeItem
} from "@motive/ui";
import { $ } from "@/common/i18n";
import { settingsFields } from "@/ui/modal/settings-fields";

import { sceneName } from "../scene-tabs/scene-tab";

interface SceneEntry {
  button: HTMLButtonElement
  tree: Tree
}

interface IScenePanel extends IComponent {
  select(id: number | null): void
  onDidOpen: Event<number>
}

export class ScenePanel extends Component<HTMLElement, Record<string, never>> implements IScenePanel {
  private readonly _onDidOpen = this._register(new Emitter<number>());
  private readonly _scenes = new Map<number, SceneEntry>();
  private readonly _list: HTMLUListElement;
  private _current?: SceneEntry;

  public constructor(target: ComponentLike) {
    super(<section className="wb-panel"/> as HTMLElement, target, {});

    const title = $("workbench.scene");
    this._list = (
      <ul className="tree wb-scenes" aria-label={title}/>
    ) as HTMLUListElement;
    this._element.append(
      <h2>{title}</h2>,
      <div className="wb-content">{this._list}</div>
    );
  }

  public get onDidOpen() {
    return this._onDidOpen.event;
  }

  public select(id: number | null) {
    if(this._current) {
      this._current.button.removeAttribute("aria-current");
      this._current.tree.element.hidden = true;
      this._current = undefined;
    }
    if(id === null) return;

    const entry = this._scenes.get(id) ?? this._createEntry(id);
    this._current = entry;
    entry.button.setAttribute("aria-current", "true");
    entry.tree.element.hidden = false;
    entry.button.scrollIntoView?.({ block: "nearest" });
  }

  private _createEntry(id: number): SceneEntry {

    // Scene

    const name = sceneName(id);
    const icon = createLucide(Layers);
    icon.setAttribute("aria-hidden", "true");
    const button = (
      <button type="button" className="tree-row">{icon}{name}</button>
    ) as HTMLButtonElement;
    const item = <li>{button}</li> as HTMLLIElement;
    this._list.append(item);
    this._register(listen(button, "click", () => this._onDidOpen.fire(id)));

    // Scene Contents

    const environment: TreeItem = {
      label: $("settings.group.environment"),
      expanded: true,
      children: [
        {
          label: $("workbench.gravity-field"),
          icon: settingsFields.gravity.icon
        },
        { label: $("workbench.ground"), icon: Minus },
        {
          label: settingsFields.wallMode.name,
          icon: settingsFields.wallMode.icon
        }
      ]
    };

    const tree = this._register(new Tree(item, {
      ariaLabel: name,
      items: [
        { label: $("workbench.objects"), icon: Folder },
        environment
      ]
    }));
    const entry = { button, tree };
    this._scenes.set(id, entry);
    return entry;
  }
}
