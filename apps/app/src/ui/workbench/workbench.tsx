import {
  Boxes,
  ChevronsLeft,
  ChevronsRight,
  type IconNode,
  Layers,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Settings as SettingsIcon,
  Shapes
} from "lucide";

import {
  Button,
  Component,
  type ComponentLike,
  listen,
  SplitView,
  Switcher,
  Tabs
} from "@motive/ui";
import iconLight from "@/assets/icons/icon-light.png";
import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";
import { modalProvider } from "@/ui/modal/modal-provider";

import {
  defaultLayout,
  loadLayout,
  saveLayout,
  type Sidebar,
  sidebars,
  sizes,
  type View
} from "./layout";
import { libraryPanel } from "./panels/library-panel";
import { observationPanel } from "./panels/observation-panel";
import { PropertiesPanel } from "./panels/properties-panel";
import { ScenePanel } from "./panels/scene-panel";
import { snapshotPanel } from "./panels/snapshot-panel";

import "./workbench.css";

function iconOptions(icon: IconNode, label: string) {
  const text = $(label);
  return { icon, ariaLabel: text, tooltip: text };
}

export class Workbench extends Component<HTMLDivElement, Record<string, never>> {
  public readonly canvasHost = <div className="wb-canvas"/> as HTMLDivElement;
  public readonly controlHost = <div className="wb-controls"/> as HTMLDivElement;
  public readonly statusHost = <div className="wb-metrics"/> as HTMLDivElement;

  private readonly _dimensions = <span/> as HTMLSpanElement;
  private readonly _backdrop = <div className="wb-backdrop"/> as HTMLDivElement;
  private readonly _columns: SplitView;
  private readonly _center: SplitView;
  private readonly _scene: SplitView;
  private readonly _inspector: SplitView;
  private readonly _sidebarButtons: Record<Sidebar, Switcher>;
  private readonly _views: Tabs<View>;
  private _layout = loadLayout();
  private _temporary?: Sidebar | null;
  private _width = window.innerWidth;

  public constructor(target: ComponentLike) {
    super(<div className="workbench"/> as HTMLDivElement, target, {});

    const menu = <nav/> as HTMLElement;
    const actions = <div className="wb-actions"/> as HTMLDivElement;
    this._element.append(<header className="wb-menu">
      <img src={iconLight} alt={$("app.name")} width={22} height={22}/>
      {menu}
      {actions}
    </header>);
    for(const name of ["file", "edit", "view", "experiment", "help"]) {
      this._register(new Button(menu, {
        text: $("workbench."+ name),
        variant: "ghost",
        size: "small",
        disabled: true
      }));
    }
    this._sidebarButtons = {
      left: this._sidebarButton(actions, PanelLeft, "left"),
      right: this._sidebarButton(actions, PanelRight, "right")
    };
    this._button(actions, RotateCcw, "workbench.reset", () => this._reset());
    this._button(actions, SettingsIcon, "panel.tooltip.settings", () => modalProvider.open("settings"));

    const activity = <div className="wb-activity"/> as HTMLDivElement;
    const primary = <aside className="wb-primary">{activity}</aside> as HTMLElement;
    const secondary = <aside className="wb-secondary"/> as HTMLElement;
    const middle = <div className="wb-middle"/> as HTMLDivElement;
    this._columns = this._register(new SplitView(this, {
      axis: "x",
      main: middle,
      min: 360,
      start: { element: primary, label: $("workbench.left"), size: sizes.left, min: 180 },
      end: { element: secondary, label: $("workbench.right"), size: sizes.right, min: 220 }
    }));
    this._columns.element.append(this._backdrop);
    const scenePanel = this._register(new ScenePanel(primary));
    this._scene = this._register(new SplitView(primary, {
      axis: "y",
      main: scenePanel.element,
      min: 128,
      end: { element: snapshotPanel(), label: $("workbench.snapshots"), size: sizes.snapshots, min: 96 }
    }));
    const library = libraryPanel();
    primary.append(library);
    this._views = this._register(new Tabs<View>(activity, { ariaLabel: $("workbench.left") }));
    this._views.addTab({
      value: "scene",
      label: $("workbench.scene"),
      icon: Boxes,
      iconOnly: true,
      panel: this._scene.element
    });
    this._views.addTab({
      value: "library",
      label: $("workbench.library"),
      icon: Shapes,
      iconOnly: true,
      panel: library
    });
    this._register(this._views.onDidChange((view) => {
      this._layout.view = view;
      saveLayout(this._layout);
    }));
    this._button(activity, ChevronsLeft, "common.close", () => this._toggle("left"));

    const scene = <div className="wb-scene"/> as HTMLDivElement;
    const scenes = this._register(new Tabs(scene, { ariaLabel: $("workbench.scene") }));
    scenes.addTab({ value: "scene", label: $("workbench.scene") + " 1", icon: Layers, panel: this.canvasHost });
    scene.append(this.canvasHost);
    this._center = this._register(new SplitView(middle, {
      axis: "y",
      main: scene,
      min: 220,
      end: { element: this.controlHost, label: $("workbench.controls"), size: sizes.controls, min: 54 }
    }));

    const properties = this._register(new PropertiesPanel(secondary));
    this._button(properties.header, ChevronsRight, "common.close", () => this._toggle("right"));
    this._inspector = this._register(new SplitView(secondary, {
      axis: "y",
      main: properties.element,
      min: 160,
      end: { element: observationPanel(), label: $("workbench.observation"), size: sizes.observation, min: 104 }
    }));

    this._element.append(<footer className="wb-status">
      <div className="wb-shortcuts"><kbd>1</kbd>{$("obj.ball")}<kbd>2</kbd>{$("obj.block")}</div>
      <div className="wb-resolution"><span>{$("workbench.canvas")}</span>{this._dimensions}</div>
      {this.statusHost}
    </footer>);

    this._restore();
    const settings = Settings.get();
    this._center.setReversed(settings.getValue("layout") === "top");
    this._register(settings.onDidChange(({ key, value }) => {
      if(key === "layout") this._center.setReversed(value === "top");
    }));
    this._register(this._columns.onResize(({ side, size }) => this._saveSize(side === "start" ? "left" : "right", size)));
    this._register(this._scene.onResize(({ size }) => this._saveSize("snapshots", size)));
    this._register(this._center.onResize(({ size }) => this._saveSize("controls", size)));
    this._register(this._inspector.onResize(({ size }) => this._saveSize("observation", size)));
    this._register(listen(window, "resize", () => {
      const width = window.innerWidth;
      if((width < 768) !== (this._width < 768) || width >= 1024) this._temporary = undefined;
      this._width = width;
      this._syncColumns();
    }));
    this._register(listen(this._backdrop, "click", () => this._closeDrawer()));
    this._register(listen(window, "keydown", (event) => {
      if(
        event.key === "Escape"
        && !this._backdrop.hidden
        && !this._element.querySelector(".is-dragging")
      ) this._closeDrawer();
    }));
  }

  public showDimensions(width: number, height: number) {
    this._dimensions.textContent = Math.round(width) + " × " + Math.round(height);
  }

  private _sidebarButton(host: HTMLElement, glyph: IconNode, side: Sidebar) {
    const button = this._register(new Switcher(host, {
      ...iconOptions(glyph, "workbench."+ side),
      variant: "ghost",
      size: "small",
      tooltipPosition: "bottom-left"
    }));
    this._register(button.onDidChange(() => this._toggle(side)));
    return button;
  }

  private _button(host: HTMLElement, glyph: IconNode, label: string, action: () => void) {
    const button = this._register(new Button(host, {
      ...iconOptions(glyph, label),
      variant: "ghost",
      size: "small",
      tooltipPosition: "bottom-left"
    }));
    this._register(button.onClick(action));
  }

  private _toggle(side: Sidebar) {
    const visible = sidebars(this._width, this._layout, this._temporary);
    if(this._width < 1024) {
      this._temporary = visible[side] ? null : side;
    } else {
      this._layout[side] = !visible[side];
      saveLayout(this._layout);
    }
    this._syncColumns();
    if(visible[side]) this._sidebarButtons[side].focus();
  }

  private _closeDrawer() {
    if(this._temporary) this._toggle(this._temporary);
  }

  private _syncColumns() {
    const { left, right } = sidebars(this._width, this._layout, this._temporary);
    const drawer = this._width < 768 && (left || right);
    this._columns.setVisible("start", left);
    this._columns.setVisible("end", right);
    this._sidebarButtons.left.value = left;
    this._sidebarButtons.right.value = right;
    this._sidebarButtons.left.element.setAttribute("aria-expanded", String(left));
    this._sidebarButtons.right.element.setAttribute("aria-expanded", String(right));
    this._backdrop.hidden = !drawer;
    this._center.element.toggleAttribute("inert", drawer);
  }

  private _saveSize(name: keyof typeof sizes, size: number) {
    this._layout.sizes[name] = size;
    saveLayout(this._layout);
  }

  private _restore() {
    const {
      left,
      right,
      snapshots,
      controls,
      observation
    } = this._layout.sizes;
    this._columns.setSize("start", left);
    this._columns.setSize("end", right);
    this._scene.setSize("end", snapshots);
    this._center.setSize("end", controls);
    this._inspector.setSize("end", observation);
    this._views.value = this._layout.view;
    this._syncColumns();
  }

  private _reset() {
    this._layout = defaultLayout();
    this._temporary = undefined;
    this._restore();
    saveLayout(this._layout);
  }
}
