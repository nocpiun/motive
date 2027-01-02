import type { IDocumentActions } from "./document-actions";

import {
  Activity,
  Boxes,
  Camera,
  ChevronsLeft,
  ChevronsRight,
  type IconNode,
  LayoutTemplate,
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
import { LibraryPanel } from "./panels/library-panel";
import { ObservationPanel } from "./panels/observation-panel";
import { PropertiesPanel } from "./panels/properties-panel";
import { ScenePanel } from "./panels/scene-panel";
import { SnapshotPanel } from "./panels/snapshot-panel";
import { TemplatePanel } from "./panels/template-panel";

const panels: Record<PanelId, { icon: IconNode, min: number }> = {
  scene: { icon: Boxes, min: 128 },
  library: { icon: Shapes, min: 96 },
  snapshots: { icon: Camera, min: 96 },
  properties: { icon: SlidersHorizontal, min: 160 },
  observation: { icon: Activity, min: 104 },
  templates: { icon: LayoutTemplate, min: 96 }
};

interface ISidebarPanels extends IDisposable {
  updateMotion(): void
  update(layout: Layout): void
  reveal(id: PanelId): void
}

export class SidebarPanels extends Disposable implements ISidebarPanels {
  private readonly _scene: ScenePanel;
  private readonly _properties: PropertiesPanel;
  private readonly _observation: ObservationPanel;

  private readonly _activity = {
    left: <div className="wb-activity"/> as HTMLDivElement,
    right: <div className="wb-activity"/> as HTMLDivElement
  };
  private readonly _elements: Record<PanelId, HTMLElement>;
  private readonly _splits = new Map<PanelId, SplitView>();
  private _left: Tabs<PanelId>;
  private _right: Tabs<PanelId>;
  private _layout: Layout;

  public constructor(
    private readonly _primary: HTMLElement,
    private readonly _secondary: HTMLElement,
    actions: IDocumentActions,
    toggle: (side: Sidebar) => void
  ) {
    super();

    // Panel Instances

    const { scenes } = actions;
    this._scene = this._register(new ScenePanel(_primary, actions));
    this._properties = this._register(new PropertiesPanel(_secondary, scenes));
    this._observation = this._register(new ObservationPanel(_secondary, scenes));
    const templates = this._register(new TemplatePanel(_secondary, actions));
    this._elements = {
      scene: this._scene.element,
      library: this._register(new LibraryPanel(_primary, scenes)).element,
      snapshots: this._register(new SnapshotPanel(_primary, scenes)).element,
      properties: this._properties.element,
      templates: templates.element,
      observation: this._observation.element
    };
    for(const id of panelIds) {
      this._elements[id].dataset.panel = id;
    }

    // Sidebar Controls

    const closeLeft = this._closeButton(this._activity.left, ChevronsLeft);
    const closeRight = this._closeButton(this._activity.right, ChevronsRight);
    this._register(closeLeft.onClick(() => toggle("left")));
    this._register(closeRight.onClick(() => toggle("right")));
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
      this._left = this._createTabs("left", this._primary, layout.tabs);
      this._right = this._createTabs("right", this._secondary, layout.rightTabs);
    }

    if(layout.view) this._left.value = layout.view;
    if(layout.rightView) this._right.value = layout.rightView;
    for(const [id, split] of this._splits) {
      split.setSize("end", layout.sizes[id]);
    }
  }

  public updateMotion() {
    this._observation.update();
    this._properties.updateMotion();
  }

  public reveal(id: PanelId) {
    const row = id === "scene" ? this._scene.currentRow : null;
    const target = row ?? this._elements[id].querySelector("h2");
    target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  private _clearGroups() {
    this._left?.dispose();
    this._right?.dispose();
    for(const split of this._splits.values()) {
      split.dispose();
    }
    this._splits.clear();
    this._primary.replaceChildren(this._activity.left);
    this._secondary.replaceChildren(this._activity.right);
  }

  private _createTabs(side: Sidebar, host: HTMLElement, groups: PanelId[][]) {
    const activity = this._activity[side];
    const tabs = new Tabs<PanelId>(activity, {
      ariaLabel: $("workbench."+ side)
    });
    activity.prepend(tabs.element);

    for(const group of groups) {
      const id = group[0];
      const tab = tabs.addTab({
        value: id,
        label: $("workbench."+ id),
        icon: panels[id].icon,
        iconOnly: true,
        panel: this._createStack(host, group)
      });
      tab.element.dataset.panel = id;
    }
    if(!groups.length) this._empty(host);

    tabs.onDidChange((id) => {
      const key = side === "left" ? "view" : "rightView";
      this._layout[key] = id;
      saveLayout(this._layout);
    });
    return tabs;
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
