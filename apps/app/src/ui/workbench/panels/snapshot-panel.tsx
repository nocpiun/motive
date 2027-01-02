import type { Scene } from "@/simulator/scene/scene";
import type { SceneManager } from "@/simulator/scene/scene-manager";

import {
  Camera,
  Pencil,
  Plus,
  RotateCcw,
  Trash2
} from "lucide";

import {
  Button,
  Component,
  type ComponentLike,
  type ContextMenuItemInfo,
  type IComponent
} from "@motive/ui";
import { $ } from "@/common/i18n";
import { modalProvider } from "@/ui/modal/modal-provider";

import { ListRow } from "./list-row";

interface ISnapshotPanel extends IComponent {
  readonly header: HTMLHeadingElement
}

export class SnapshotPanel extends Component<HTMLElement> implements ISnapshotPanel {
  public readonly header = <h2>{$("workbench.snapshots")}</h2> as HTMLHeadingElement;
  private readonly _list = <ul className="tree wb-list"/> as HTMLUListElement;
  private readonly _empty = <div className="wb-empty"/> as HTMLDivElement;
  private readonly _create: Button;
  private readonly _rows = new Map<number, ListRow>();
  private _scene?: Scene;

  public constructor(target: ComponentLike, scenes: SceneManager) {
    super(<section className="wb-panel wb-snapshots"/> as HTMLElement, target, {});

    // UI

    this._empty.textContent = $("workbench.no-snapshots");
    this._element.append(
      this.header,
      <div className="wb-content">{this._list}{this._empty}</div>
    );
    this._create = this._register(new Button(this.header, {
      icon: Plus,
      ariaLabel: $("workbench.new-snapshot"),
      tooltip: $("workbench.new-snapshot"),
      tooltipPosition: "top-left",
      size: "small",
      variant: "ghost"
    }));
    this._sync(scenes.active);

    // Event Listeners

    this._register(this._create.onClick(() => this._scene?.createSnapshot()));
    this._register(scenes.onDidChange((change) => {
      if(change === "active" || change === "snapshots") this._sync(scenes.active);
    }));
  }

  private _sync(scene: Scene | null) {
    if(scene !== this._scene) this._clear();
    this._scene = scene;
    this._create.disabled = !scene || scene.template;

    const snapshots = scene?.snapshots ?? [];
    const available = new Set(snapshots.map(({ id }) => id));
    this._empty.hidden = !!snapshots.length;
    for(const [id, row] of this._rows) {
      if(available.has(id)) continue;
      row.dispose();
      this._rows.delete(id);
    }

    for(const snapshot of snapshots) {
      const { id, time } = snapshot;
      let row = this._rows.get(id);
      if(!row) {
        row = new ListRow(this._list, {
          icon: Camera,
          open: () => scene.restoreSnapshot(id),
          menu: () => this._menu(scene, id)
        });
        this._rows.set(id, row);
        this._list.prepend(row.element);
      }
      row.update(snapshot.name, false, time.toFixed(3) + " s");
    }
  }

  private _menu(scene: Scene, id: number): ContextMenuItemInfo[] {
    const snapshot = scene.snapshots.find((item) => item.id === id);
    const { name } = snapshot;
    return [
      {
        text: $("workbench.restore"),
        icon: RotateCcw,
        action: () => scene.restoreSnapshot(id)
      },
      {
        text: $("workbench.rename"),
        icon: Pencil,
        action: () => modalProvider.open("item", {
          action: "rename",
          name,
          nameTaken: (value: string) => scene.snapshotNameTaken(id, value),
          submit: (value: string) => scene.renameSnapshot(id, value)
        })
      },
      { separator: true },
      {
        text: $("workbench.delete"),
        icon: Trash2,
        action: () => modalProvider.open("item", {
          action: "delete",
          name,
          submit: () => scene.deleteSnapshot(id)
        })
      }
    ];
  }

  private _clear() {
    for(const row of this._rows.values()) {
      row.dispose();
    }
    this._rows.clear();
  }

  public override dispose() {
    this._clear();
    super.dispose();
  }
}
