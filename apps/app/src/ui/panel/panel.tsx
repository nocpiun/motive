import type { Render } from "@/simulator/render/render";
import type { Tool } from "@/simulator/object";

import {
  type IconNode,
  Box,
  BrickWall,
  FilePlus2,
  Info,
  MousePointer2,
  Pause,
  Play,
  RotateCw,
  Settings as SettingsIcon,
  Share,
  StepForward
} from "lucide";

import { Emitter, type Event } from "@motive/core";
import {
  type Button,
  ButtonGroup,
  Component,
  type ComponentLike,
  contextMenuProvider,
  createElement,
  type IComponent,
  listen,
  Switcher
} from "@motive/ui";
import { modalProvider } from "@/ui/modal/modal-provider";
import { Settings } from "@/common/settings";
import { $ } from "@/common/i18n";

import "./panel.css";

interface IPanel extends IComponent {
  /**
   * Link a renderer to the panel,
   * so that the panel can add, remove and change objects in the system,
   * which will then be rendered into the canvas by the renderer linked.
   */
  linkRenderer(renderer: Render): void
  syncPause(): void
  addObjectSwitcher(
    id: Tool,
    displayName: string,
    icon: IconNode,
    disabled?: boolean,
    defaultValue?: boolean
  ): Switcher

  onSelectedObjectChange: Event<Tool>
}

export class Panel extends Component<HTMLDivElement, Record<string, never>> implements IPanel {
  private _renderer: Render | null = null;

  private readonly _onSelectedObjectChange = this._register(new Emitter<Tool>());

  private _mouseModeSwitcher: Switcher;
  private _wallModeSwitcher: Switcher;
  private _stepButton: Button;
  private _pauseSwitcher: Switcher;
  private readonly _switchers: Switcher[] = [];
  private readonly _switcherContainer: HTMLElement;
  private _selected: Switcher;
  private _modalAutoPause = false;

  public constructor(target: ComponentLike) {
    super(<div className="panel"/> as HTMLDivElement, target, {});

    // UI

    const toolbar = createElement("div", this);
    toolbar.classList.add("panel-toolbar");

    const left = createElement("div", toolbar);
    left.className = "panel-toolbar-left-split";
    this._createControls(left);

    const right = createElement("div", toolbar);
    right.className = "panel-toolbar-right-split";
    this._createActions(right);

    this._switcherContainer = createElement("div", this);
    this._switcherContainer.className = "panel-switcher-container";

    // Context Menu

    this._initContextMenu();

    // Event Listeners

    this._initListeners();
  }

  private _createControls(target: HTMLElement) {
    const group = this._register(new ButtonGroup(target));
    const settings = Settings.get();

    group.addButton({
      icon: SettingsIcon,
      tooltip: $("panel.tooltip.settings")
    }, () => modalProvider.open("settings"));

    group.addButton({
      icon: Box,
      tooltip: $("panel.tooltip.manager")
    }, () => this._openManager());

    this._mouseModeSwitcher = group.addSwitcher({
      icon: MousePointer2,
      tooltip: $("panel.tooltip.mouse-mode")
    }, (active) => {
      this._renderer.setMouseMode(active);
      if(this._selected) this._selected.value = !active;
    });

    this._wallModeSwitcher = group.addSwitcher({
      icon: BrickWall,
      tooltip: $("panel.tooltip.wall"),
      defaultValue: settings.getValue("wallMode")
    }, (active) => settings.setValue("wallMode", active));

    group.addButton({
      icon: RotateCw,
      tooltip: $("panel.tooltip.refresh")
    }, () => this._renderer.refresh());

    this._pauseSwitcher = group.addSwitcher({
      icon: Pause,
      tooltip: $("panel.tooltip.pause")
    }, (active) => this._setPaused(active));

    this._stepButton = group.addButton({
      icon: StepForward,
      tooltip: $("panel.tooltip.step"),
      disabled: true
    }, () => this._renderer.step());
  }

  private _createActions(target: HTMLElement) {
    const group = this._register(new ButtonGroup(target));

    group.addButton({
      icon: Share,
      tooltip: $("panel.tooltip.export")
    });

    group.addButton({
      icon: FilePlus2,
      tooltip: $("panel.tooltip.import")
    }, () => modalProvider.open("import", { renderer: this._renderer }));

    group.addButton({
      icon: Info,
      tooltip: $("panel.tooltip.about"),
      tooltipPosition: "top-left"
    }, () => modalProvider.open("about"));
  }

  private _openManager() {
    modalProvider.open("manager", { objects: this._renderer.getObjects() });
  }

  private _initContextMenu() {
    this._register(contextMenuProvider.registerContextMenu(this, [
      {
        text: $("panel.ctx.refresh"),
        icon: RotateCw,
        action: () => this._renderer.refresh()
      },
      {
        text: $("panel.ctx.clear"),
        action: () => this._renderer.clearObjects()
      },
      { separator: true },
      {
        text: $("panel.ctx.settings"),
        icon: SettingsIcon,
        action: () => modalProvider.open("settings")
      },
      {
        text: $("panel.ctx.manager"),
        icon: Box,
        action: () => this._openManager()
      },
      {
        text: $("panel.ctx.about"),
        icon: Info,
        action: () => modalProvider.open("about")
      }
    ]));
  }

  private _initListeners() {

    // Wall Mode

    this._register(Settings.get().onDidChange(({ key, value }) => {
      if(key === "wallMode" && typeof value === "boolean") {
        this._wallModeSwitcher.value = value;
      }
    }));

    // Keyboard Shortcuts

    this._register(listen(document.body, "keydown", (e) => {
      if(
        e.isComposing
        || e.ctrlKey
        || e.metaKey
        || e.altKey
        || this._element.closest("[inert]")
        || modalProvider.getCurrentModal()
      ) return;
      if(
        e.target instanceof HTMLElement
        && (e.target.isContentEditable || e.target.closest("input, textarea, select"))
      ) return;
      if(/^[1-9]$/.test(e.key)) this._switchers[Number(e.key) - 1]?.select();
    }));

    // Modal Auto-Pause

    this._register(modalProvider.onModalOpen(() => {
      if(!this._renderer || this._renderer.isPaused) return;

      this._setPaused(true);
      this._modalAutoPause = true;
    }));
    this._register(modalProvider.onModalClose(() => {
      if(!this._modalAutoPause || modalProvider.getCurrentModal()) return;

      this._setPaused(false);
      this._modalAutoPause = false;
    }));
  }

  private _setPaused(paused: boolean) {
    if(paused) {
      this._renderer.pause();
    } else {
      this._renderer.unpause();
    }
    this.syncPause();
  }

  public syncPause() {
    const paused = this._renderer.isPaused;
    this._pauseSwitcher.value = paused;
    this._pauseSwitcher.setIcon(paused ? Play : Pause);
    const tooltip = paused ? "panel.tooltip.unpause" : "panel.tooltip.pause";
    this._pauseSwitcher.setTooltip($(tooltip));
    this._stepButton.disabled = !paused;
  }

  public linkRenderer(renderer: Render) {
    if(this._renderer === renderer) return;

    this._renderer = renderer;
    this.syncPause();
  }

  public addObjectSwitcher(
    id: Tool,
    displayName: string,
    icon: IconNode,
    disabled = false,
    defaultValue = false
  ) {
    const switcher = this._register(new Switcher(this._switcherContainer, {
      id: "btn.obj."+ id,
      text: displayName,
      icon,
      disabled,
      defaultValue,
      contextMenuItems: [
        {
          text: $("panel.button.ctx.select"),
          action: () => switcher.select()
        }
      ]
    }));
    this._switchers.push(switcher);
    if(defaultValue) this._selected = switcher;

    this._register(switcher.onDidChange(() => {
      this._selectObject(id, switcher);
    }));
    return switcher;
  }

  private _selectObject(id: Tool, switcher: Switcher) {
    if(this._mouseModeSwitcher.value) {
      this._mouseModeSwitcher.value = false;
      this._renderer.setMouseMode(false);
    }

    if(this._selected === switcher && !switcher.value) {
      switcher.value = true;
      return;
    }

    if(this._selected) this._selected.value = false;
    this._selected = switcher;
    switcher.value = true;
    this._onSelectedObjectChange.fire(id);
  }

  public get onSelectedObjectChange() {
    return this._onSelectedObjectChange.event;
  }
}
