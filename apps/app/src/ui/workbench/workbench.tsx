import {
  type IconNode,
  Layers,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Settings as SettingsIcon
} from "lucide";

import {
  Button,
  Component,
  type ComponentLike,
  type IComponent,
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
  sizes
} from "./layout";
import { PanelDrag } from "./panel-drag";
import { movePanel, type PanelSource, type PanelTarget } from "./panel-move";
import { SidebarPanels } from "./sidebar-panels";

import "./workbench.css";

function iconOptions(icon: IconNode, label: string) {
  const text = $(label);
  return { icon, ariaLabel: text, tooltip: text };
}

interface IWorkbench extends IComponent<HTMLDivElement> {
  readonly canvasHost: HTMLDivElement
  readonly controlHost: HTMLDivElement
  readonly statusHost: HTMLDivElement

  showDimensions(width: number, height: number): void
}

export class Workbench extends Component<HTMLDivElement, Record<string, never>> implements IWorkbench {
  public readonly canvasHost = <div className="wb-canvas"/> as HTMLDivElement;
  public readonly controlHost = <div className="wb-controls"/> as HTMLDivElement;
  public readonly statusHost = <div className="wb-metrics"/> as HTMLDivElement;

  private readonly _dimensions = <span/> as HTMLSpanElement;
  private readonly _backdrop = <div className="wb-backdrop"/> as HTMLDivElement;
  private readonly _columns: SplitView;
  private readonly _center: SplitView;
  private readonly _panels: SidebarPanels;
  private readonly _sidebarButtons: Record<Sidebar, Switcher>;
  private _layout = loadLayout();
  private _temporary?: Sidebar | null;
  private _width = window.innerWidth;

  public constructor(target: ComponentLike) {
    super(<div className="workbench"/> as HTMLDivElement, target, {});

    // Menu Bar

    this._sidebarButtons = this._createMenu();

    // Workspace

    const primary = <aside className="wb-primary"/> as HTMLElement;
    const middle = <div className="wb-middle"/> as HTMLDivElement;
    const secondary = <aside className="wb-secondary"/> as HTMLElement;

    this._columns = this._register(new SplitView(this, {
      axis: "x",
      main: middle,
      min: 360,
      start: {
        element: primary,
        label: $("workbench.left"),
        size: sizes.left,
        min: 180
      },
      end: {
        element: secondary,
        label: $("workbench.right"),
        size: sizes.right,
        min: 220
      }
    }));
    this._columns.element.append(this._backdrop);

    this._center = this._createCenter(middle);
    this._panels = this._register(new SidebarPanels(primary, secondary, (side) => {
      this._toggle(side);
    }));
    this._register(new PanelDrag(this._element, (source, target) => {
      this._movePanel(source, target);
    }));

    // Status Bar

    this._element.append(
      <footer className="wb-status">
        <div className="wb-shortcuts">
          <kbd>1</kbd>{$("obj.ball")}
          <kbd>2</kbd>{$("obj.block")}
        </div>
        <div className="wb-resolution">
          <span>{$("workbench.canvas")}</span>
          {this._dimensions}
        </div>
        {this.statusHost}
      </footer>
    );

    // Layout Preferences

    this._restore();
    this._center.setReversed(Settings.get().getValue("layout") === "top");
    this._initListeners();
  }

  private _createMenu() {
    const menu = <nav/> as HTMLElement;
    const actions = <div className="wb-actions"/> as HTMLDivElement;

    this._element.append(
      <header className="wb-menu">
        <img src={iconLight} alt={$("app.name")} width={22} height={22}/>
        {menu}
        {actions}
      </header>
    );

    for(const name of ["file", "edit", "view", "experiment", "help"]) {
      this._register(new Button(menu, {
        text: $("workbench."+ name),
        variant: "ghost",
        size: "small",
        disabled: true
      }));
    }

    const left = this._sidebarButton(actions, PanelLeft, "left");
    const right = this._sidebarButton(actions, PanelRight, "right");

    this._button(actions, RotateCcw, "workbench.reset", () => this._reset());
    this._button(actions, SettingsIcon, "panel.tooltip.settings", () => {
      modalProvider.open("settings");
    });

    return { left, right };
  }

  private _createCenter(middle: HTMLElement) {
    const scene = <div className="wb-scene"/> as HTMLDivElement;
    const tabs = this._register(new Tabs(scene, {
      ariaLabel: $("workbench.scene")
    }));
    tabs.addTab({
      value: "scene",
      label: $("workbench.scene") + " 1",
      icon: Layers,
      panel: this.canvasHost
    });
    scene.append(this.canvasHost);

    return this._register(new SplitView(middle, {
      axis: "y",
      main: scene,
      min: 220,
      end: {
        element: this.controlHost,
        label: $("workbench.controls"),
        size: sizes.controls,
        min: 54
      }
    }));
  }

  private _movePanel(source: PanelSource, target: PanelTarget) {
    const side = target.side === "right" ? "right" : "left";
    const visible = sidebars(this._width, this._layout, this._temporary);
    if(!visible[side]) this._setSidebar(side, true);

    const groups = movePanel(this._layout, source, target);
    this._layout = { ...this._layout, ...groups };
    this._panels.update(this._layout);
    this._panels.reveal(source.id);
    saveLayout(this._layout);
  }

  private _initListeners() {

    // View Preferences

    this._register(Settings.get().onDidChange(({ key, value }) => {
      if(key === "layout") this._center.setReversed(value === "top");
    }));

    // Pane Sizes

    this._register(this._columns.onResize(({ side, size }) => {
      this._saveSize(side === "start" ? "left" : "right", size);
    }));
    this._register(this._center.onResize(({ size }) => {
      this._saveSize("controls", size);
    }));

    // Responsive Sidebars

    this._register(listen(window, "resize", () => {
      const width = window.innerWidth;
      const drawerModeChanged = (width < 768) !== (this._width < 768);
      if(drawerModeChanged || width >= 1024) this._temporary = undefined;

      this._width = width;
      this._syncColumns();
    }));
    this._register(listen(this._backdrop, "click", () => this._closeDrawer()));
    this._register(listen(window, "keydown", (event) => {
      if(event.defaultPrevented || event.key !== "Escape") return;
      if(this._backdrop.hidden) return;
      if(this._element.querySelector(".is-dragging")) return;
      this._closeDrawer();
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

    button.element.dataset.sidebar = side;
    this._register(button.onDidChange(() => this._toggle(side)));
    return button;
  }

  private _button(
    host: HTMLElement,
    glyph: IconNode,
    label: string,
    action: () => void
  ) {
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
    this._setSidebar(side, !visible[side]);
    if(this._width >= 1024) saveLayout(this._layout);
    if(visible[side]) this._sidebarButtons[side].focus();
  }

  private _setSidebar(side: Sidebar, visible: boolean) {
    if(this._width < 1024) {
      this._temporary = visible ? side : null;
    } else {
      this._layout[side] = visible;
    }
    this._syncColumns();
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
    const { left, right, controls } = this._layout.sizes;

    this._columns.setSize("start", left);
    this._columns.setSize("end", right);
    this._center.setSize("end", controls);
    this._panels.update(this._layout);
    this._syncColumns();
  }

  private _reset() {
    this._layout = defaultLayout();
    this._temporary = undefined;
    this._restore();
    saveLayout(this._layout);
  }
}
