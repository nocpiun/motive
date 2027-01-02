import type { SceneManager } from "@/simulator/scene/scene-manager";

import {
  FilePlus2,
  type IconNode,
  LayoutTemplate,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Save,
  Settings as SettingsIcon
} from "lucide";

import {
  Button,
  Component,
  type ComponentLike,
  type IComponent,
  listen,
  SplitView,
  Switcher
} from "@motive/ui";
import iconDark from "@/assets/icons/icon-dark.png";
import iconLight from "@/assets/icons/icon-light.png";
import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";
import { isDarkMode, onDidChangeTheme } from "@/common/theme";
import { modalProvider } from "@/ui/modal/modal-provider";
import { StatusBar } from "@/ui/status-bar/status-bar";

import { DocumentActions } from "./document-actions";
import { EditorCommands, type IEditorCommands } from "./editor-commands";
import {
  defaultLayout,
  loadLayout,
  type PanelId,
  saveLayout,
  type Sidebar,
  sidebars,
  sizes
} from "./layout";
import { openMenu } from "./menu";
import { PanelDrag } from "./panel-drag";
import { movePanel, type PanelSource, type PanelTarget } from "./panel-move";
import { SceneTabs } from "./scene-tabs/scene-tabs";
import { SidebarPanels } from "./sidebar-panels";

import "./workbench.css";

function iconOptions(icon: IconNode, label: string) {
  const text = $(label);
  return { icon, ariaLabel: text, tooltip: text };
}

interface IWorkbench extends IComponent<HTMLDivElement> {
  readonly canvasHost: HTMLDivElement
  readonly controlHost: HTMLDivElement
  readonly sceneTabs: SceneTabs
  readonly statusBar: StatusBar
  readonly commands: IEditorCommands
  updateMotion(): void
  revealPanel(id: PanelId): void
}

export class Workbench extends Component<HTMLDivElement, Record<string, never>> implements IWorkbench {
  public readonly canvasHost = <div className="wb-canvas"/> as HTMLDivElement;
  public readonly controlHost = <div className="wb-controls"/> as HTMLDivElement;
  public readonly sceneTabs: SceneTabs;
  public readonly statusBar: StatusBar;
  public readonly commands: IEditorCommands;

  private readonly _backdrop = <div className="wb-backdrop"/> as HTMLDivElement;
  private readonly _documents: DocumentActions;
  private readonly _columns: SplitView;
  private readonly _center: SplitView;
  private readonly _panels: SidebarPanels;
  private readonly _sidebarButtons: Record<Sidebar, Switcher>;
  private _layout = loadLayout();
  private _temporary?: Sidebar | null;
  private _width = window.innerWidth;

  public constructor(
    target: ComponentLike,
    private readonly _scenes: SceneManager
  ) {
    super(<div className="workbench"/> as HTMLDivElement, target, {});

    // Menu Bar

    this._documents = this._register(new DocumentActions(_scenes));
    this.commands = this._register(new EditorCommands(this._documents));
    this._register(this.commands.onRevealPanel((id) => this.revealPanel(id)));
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

    this._panels = this._register(new SidebarPanels(
      primary,
      secondary,
      this._documents,
      (side) => this._toggle(side)
    ));
    this._register(new PanelDrag(this._element, (source, target) => {
      this._movePanel(source, target);
    }));

    // Scene Editor

    const scene = <div className="wb-scene"/> as HTMLDivElement;
    this.sceneTabs = this._register(new SceneTabs(scene, this.canvasHost, _scenes));
    this._initScenes(scene);
    this._center = this._createCenter(middle, scene);

    // Status Bar

    this.statusBar = this._register(new StatusBar(this));
    this._register(this.statusBar.onFit(() => this.commands.fit()));

    // Layout Preferences

    this._restore();
    this._center.setReversed(Settings.get().getValue("layout") === "top");
    this._initListeners();
  }

  public updateMotion() {
    this._panels.updateMotion();
  }

  private _createMenu() {

    // Logo

    const logo = (
      <img alt={$("app.name")} width={22} height={22}/>
    ) as HTMLImageElement;
    const updateLogo = (dark: boolean) => {
      logo.src = dark ? iconDark : iconLight;
    };
    updateLogo(isDarkMode());
    this._register(onDidChangeTheme(updateLogo));

    // Menu Items

    const menu = <nav /> as HTMLElement;
    const actions = <div className="wb-actions"/> as HTMLDivElement;

    this._element.append(
      <header className="wb-menu">
        {logo}
        {menu}
        {actions}
      </header>
    );

    for(const name of ["file", "edit", "view", "experiment", "help"]) {
      const button = this._register(new Button(menu, {
        text: $("workbench."+ name),
        variant: "ghost",
        size: "small"
      }));
      this._register(button.onClick(() => {
        if(name === "file") {
          this._fileMenu(button.element);
        } else {
          this.commands.menu(name, button.element);
        }
      }));
      if(name === "experiment") {
        this._register(this._scenes.onDidChange((change) => {
          if(change !== "active") return;
          const { active } = this._scenes;
          button.disabled = !active || active.template;
        }));
      }
    }

    // Workbench Actions

    const left = this._sidebarButton(actions, PanelLeft, "left");
    const right = this._sidebarButton(actions, PanelRight, "right");

    this._button(actions, RotateCcw, "workbench.reset", () => this._reset());
    this._button(actions, SettingsIcon, "panel.tooltip.settings", () => {
      modalProvider.open("settings");
    });

    return { left, right };
  }

  private _fileMenu(button: HTMLElement) {
    const { active } = this._scenes;
    openMenu(button, [
      {
        text: $("workbench.new-scene"),
        icon: FilePlus2,
        action: () => queueMicrotask(() => this.sceneTabs.create(button))
      },
      {
        text: $("workbench.save-scene") + "  Ctrl+S",
        icon: Save,
        hidden: !active || active.template,
        action: () => this._documents.save()
      },
      { separator: true },
      ...this._documents.templateMenu()
    ]);
  }

  private _initScenes(scene: HTMLElement) {

    // Empty State

    const empty = (
      <div className="wb-no-scene">
        <span className="wb-empty-logo" role="img" aria-label={$("app.name")}/>
      </div>
    ) as HTMLDivElement;
    scene.append(this.canvasHost, empty);

    const create = this._register(new Button(empty, {
      text: $("workbench.new-scene"),
      icon: FilePlus2,
      variant: "ghost"
    }));
    const template = this._register(new Button(empty, {
      text: $("workbench.new-template"),
      icon: LayoutTemplate,
      variant: "ghost"
    }));
    this._register(create.onClick(() => this.sceneTabs.create(create.element)));
    this._register(template.onClick(() => this._documents.newTemplate()));

    // Scene Selection

    this._register(this._documents.onDidOpen((id) => {
      if(this._width < 768) this._closeDrawer();
      if(id === this.sceneTabs.current) this._showPanel("properties", false);
      this.sceneTabs.open(id);
    }));
    this._register(this.sceneTabs.onDidChange((id) => {
      this.controlHost.toggleAttribute("inert", id === null);
      this.canvasHost.setAttribute("aria-hidden", String(id === null));
      empty.hidden = id !== null;
      if(!empty.hidden) create.element.focus();
    }));
    this.sceneTabs.open();
    this._register(this.sceneTabs.onDidChange((id) => {
      if(id !== null) this._showPanel("properties", false);
    }));

    // Object Selection

    this._register(this._scenes.onDidChange((change) => {
      if(change !== "selection" || !this._scenes.active?.selected) return;
      this._showSelection();
    }));

    // Modal Navigation

    // Keep keyboard navigation in the same scene until the modal releases it.
    const syncNavigation = () => {
      const blocked = !!modalProvider.getCurrentModal();
      this._element.toggleAttribute("inert", blocked);
    };
    this._register(modalProvider.onModalOpen(syncNavigation));
    this._register(modalProvider.onModalClose(syncNavigation));
  }

  private _createCenter(middle: HTMLElement, scene: HTMLElement) {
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

  public revealPanel(id: PanelId) {
    this._showPanel(id, true);
  }

  private _showPanel(id: PanelId, expand: boolean) {
    const layout = this._layout;
    const left = layout.tabs.find((group) => group.includes(id));
    const right = layout.rightTabs.find((group) => group.includes(id));
    if(left) {
      layout.view = left[0];
      if(expand) this._setSidebar("left", true);
    } else if(right) {
      layout.rightView = right[0];
      if(expand) this._setSidebar("right", true);
    }

    this._panels.update(layout);
    this._panels.reveal(id);
    saveLayout(layout);
  }

  private _showSelection() {
    const layout = this._layout;
    const visible = sidebars(this._width, layout, this._temporary);
    // When both panels share one sidebar, prefer the editable properties.
    const findGroup = (tabs: PanelId[][]) => (
      tabs.find((group) => group.includes("properties"))
      ?? tabs.find((group) => group.includes("scene"))
    );

    const left = visible.left ? findGroup(layout.tabs) : undefined;
    const right = visible.right ? findGroup(layout.rightTabs) : undefined;
    const view = left ? left[0] : layout.view;
    const rightView = right ? right[0] : layout.rightView;
    if(view !== layout.view || rightView !== layout.rightView) {
      layout.view = view;
      layout.rightView = rightView;
      this._panels.update(layout);
      saveLayout(layout);
    }

    if(left?.includes("scene") || right?.includes("scene")) {
      this._panels.reveal("scene");
    }
  }

  private _movePanel(source: PanelSource, target: PanelTarget) {
    const { side } = target;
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
