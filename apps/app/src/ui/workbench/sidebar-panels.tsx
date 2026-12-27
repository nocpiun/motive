import {
  Activity,
  Boxes,
  Camera,
  ChevronsLeft,
  ChevronsRight,
  type IconNode,
  Shapes,
  SlidersHorizontal
} from "lucide";

import { Disposable, type IDisposable } from "@motive/core";
import { Button, SplitView, Tabs } from "@motive/ui";
import { $ } from "@/common/i18n";

import {
  type Layout,
  panelIds,
  type PanelId,
  saveLayout,
  type Sidebar,
  sizes
} from "./layout";
import { samePanels } from "./panel-move";
import { libraryPanel } from "./panels/library-panel";
import { observationPanel } from "./panels/observation-panel";
import { PropertiesPanel } from "./panels/properties-panel";
import { ScenePanel } from "./panels/scene-panel";
import { snapshotPanel } from "./panels/snapshot-panel";

const panels: Record<PanelId, { icon: IconNode, min: number }> = {
  scene: { icon: Boxes, min: 128 },
  library: { icon: Shapes, min: 96 },
  snapshots: { icon: Camera, min: 96 },
  properties: { icon: SlidersHorizontal, min: 160 },
  observation: { icon: Activity, min: 104 }
};

interface ISidebarPanels extends IDisposable {
  readonly scene: ScenePanel

  update(layout: Layout): void
  reveal(id: PanelId): void
}

export class SidebarPanels extends Disposable implements ISidebarPanels {
  public readonly scene: ScenePanel;

  private readonly _activity = <div className="wb-activity"/> as HTMLDivElement;
  private readonly _elements: Record<PanelId, HTMLElement>;
  private readonly _closeRight: Button;
  private readonly _splits = new Map<PanelId, SplitView>();
  private _views: Tabs<PanelId>;
  private _layout: Layout;

  public constructor(
    private readonly _primary: HTMLElement,
    private readonly _secondary: HTMLElement,
    toggle: (side: Sidebar) => void
  ) {
    super();

    // Panel Instances

    this.scene = this._register(new ScenePanel(_primary));
    this._elements = {
      scene: this.scene.element,
      library: libraryPanel(),
      snapshots: snapshotPanel(),
      properties: this._register(new PropertiesPanel(_secondary)).element,
      observation: observationPanel()
    };
    for(const id of panelIds) {
      this._elements[id].dataset.panel = id;
    }

    // Sidebar Controls

    const closeLeft = this._closeButton(this._activity, ChevronsLeft);
    this._closeRight = this._closeButton(_secondary, ChevronsRight);
    this._register(closeLeft.onClick(() => toggle("left")));
    this._register(this._closeRight.onClick(() => toggle("right")));
    this._register({ dispose: () => this._clearGroups() });
  }

  private _closeButton(host: HTMLElement, icon: IconNode) {
    const label = $("common.close");
    return this._register(new Button(host, {
      icon,
      ariaLabel: label,
      tooltip: label,
      variant: "ghost",
      size: "small",
      tooltipPosition: "bottom-left"
    }));
  }

  public update(layout: Layout) {
    const regroup = !this._layout || !samePanels(this._layout, layout);
    this._layout = layout;
    if(regroup) {
      this._clearGroups();
      this._createTabs();
      this._createRightStack();
    }

    if(layout.view) this._views.value = layout.view;
    for(const [id, split] of this._splits) {
      split.setSize("end", layout.sizes[id]);
    }
  }

  public reveal(id: PanelId) {
    const header = this._elements[id].querySelector("h2");
    header.scrollIntoView?.({ block: "nearest" });
  }

  private _clearGroups() {
    this._views?.dispose();
    for(const split of this._splits.values()) {
      split.dispose();
    }
    this._splits.clear();
    this._primary.replaceChildren(this._activity);
    this._secondary.replaceChildren();
  }

  private _createTabs() {
    this._views = new Tabs<PanelId>(this._activity, {
      ariaLabel: $("workbench.left")
    });
    this._activity.prepend(this._views.element);
    for(const group of this._layout.tabs) {
      const id = group[0];
      const tab = this._views.addTab({
        value: id,
        label: $("workbench."+ id),
        icon: panels[id].icon,
        iconOnly: true,
        panel: this._createStack(this._primary, group)
      });
      tab.element.dataset.panel = id;
    }

    this._views.onDidChange((id) => {
      this._layout.view = id;
      saveLayout(this._layout);
    });
    if(!this._layout.tabs.length) this._empty(this._primary);
  }

  private _createRightStack() {
    const ids = this._layout.rightPanels;
    if(ids.length) {
      this._createStack(this._secondary, ids);
      this._elements[ids[0]].querySelector("h2").append(this._closeRight.element);
    } else {
      this._empty(this._secondary).append(this._closeRight.element);
    }
  }

  private _empty(host: HTMLElement) {
    const empty = <div className="wb-drop-empty">{$("workbench.drop-panel")}</div>;
    return host.appendChild(empty);
  }

  private _createStack(host: HTMLElement, ids: PanelId[]) {
    const stack = <div className="wb-stack"/> as HTMLDivElement;
    host.append(stack);

    // The top panel fills the space left by the resizable panels below it.
    let main = this._pane(ids[0]);
    let min = panels[ids[0]].min;
    stack.append(main);
    for(const id of ids.slice(1)) {
      const split = new SplitView(stack, {
        axis: "y",
        main,
        min,
        end: {
          element: this._pane(id),
          label: $("workbench."+ id),
          size: sizes[id],
          min: panels[id].min
        }
      });
      split.onResize(({ size }) => {
        this._layout.sizes[id] = size;
        saveLayout(this._layout);
      });
      this._splits.set(id, split);
      main = split.element;
      min += panels[id].min + 1;
    }

    main.style.minHeight = min + "px";
    return stack;
  }

  private _pane(id: PanelId) {
    // SplitView owns the wrapper's sizing. Keep the panel and its draft alive.
    const pane = <div className="wb-pane"/> as HTMLDivElement;
    pane.append(this._elements[id]);
    return pane;
  }
}
