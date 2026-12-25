import type { Render } from "@/simulator/render/render";
import type { Tool } from "@/simulator/object";

import { Emitter, type Event, type IDisposable } from "@motive/core";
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
  StepForward,
} from "lucide";

import { modalProvider } from "@/ui/modal/modal-provider";
import { getVersionString } from "@/common/global";
import { Settings } from "@/common/settings";
import { $ } from "@/common/i18n";

import "./panel.css";

export interface PanelOptions {
  statusTarget?: HTMLElement
}

const defaultOptions: PanelOptions = { };

interface IPanel extends IComponent {
  /**
   * Link a renderer to the panel,
   * so that the panel can add, remove and change objects in the system,
   * which will then be rendered into the canvas by the renderer linked.
   */
  linkRenderer(renderer: Render): void
  addObjectSwitcher(id: Tool, displayName: string, icon: IconNode, disabled?: boolean, defaultValue?: boolean): Switcher

  onSelectedObjectChange: Event<Tool>
}

export class Panel extends Component<HTMLDivElement, PanelOptions> implements IPanel {
  private _renderer: Render | null = null;
  private _frames?: IDisposable;

  // events
  private _onSelectedObjectChange = new Emitter<Tool>();

  private _mouseModeSwitcher: Switcher;
  private _wallModeSwitcher: Switcher;
  private _stepButton: Button;
  private _pauseSwitcher: Switcher;
  private _fpsLabel: HTMLSpanElement;
  private readonly _switchers: Switcher[] = [];
  private readonly _switcherContainer: HTMLElement;
  private _selected: Switcher;
  private _modalAutoPause: boolean = false;

  public constructor(target: ComponentLike, _options?: PanelOptions) {
    super(
      <div className="panel"/> as HTMLDivElement,
      target,
      defaultOptions,
      _options
    );

    // UI

    const toolbar = createElement("div", this);
    toolbar.classList.add("panel-toolbar");

    const leftSplit = createElement("div", toolbar);
    leftSplit.classList.add("panel-toolbar-left-split");
    const toolbarLeftGroup = this._register(new ButtonGroup(leftSplit));
    toolbarLeftGroup.addButton({ icon: SettingsIcon, tooltip: $("panel.tooltip.settings") }, () => modalProvider.open("settings"));
    toolbarLeftGroup.addButton({ icon: Box, tooltip: $("panel.tooltip.manager") }, () => modalProvider.open("manager", { objects: this._renderer.getObjects() }));
    this._mouseModeSwitcher = toolbarLeftGroup.addSwitcher({ icon: MousePointer2, tooltip: $("panel.tooltip.mouse-mode") }, (active) => {
      this._renderer.setMouseMode(active);
      if(this._selected) this._selected.value = !active;
    });
    this._wallModeSwitcher = toolbarLeftGroup.addSwitcher({ icon: BrickWall, tooltip: $("panel.tooltip.wall"), defaultValue: Settings.get().getValue("wallMode") }, (isActive) => Settings.get().setValue("wallMode", isActive));
    toolbarLeftGroup.addButton({ icon: RotateCw, tooltip: $("panel.tooltip.refresh") }, () => this._renderer.refresh());
    this._pauseSwitcher = toolbarLeftGroup.addSwitcher({ icon: Pause, tooltip: $("panel.tooltip.pause") }, (isActive) => {
      this._setPaused(isActive);
    });
    this._stepButton = toolbarLeftGroup.addButton({ icon: StepForward, tooltip: $("panel.tooltip.step"), disabled: true }, () => this._renderer.step());

    const rightSplit = createElement("div", toolbar);
    rightSplit.classList.add("panel-toolbar-right-split");
    const status = this._options.statusTarget ?? rightSplit;
    this._fpsLabel = createElement("span", status);
    const versionLabel = createElement("span", status);
    this._register({
      dispose: () => {
        this._fpsLabel.remove();
        versionLabel.remove();
      }
    });
    versionLabel.textContent = getVersionString();
    const toolbarRightGroup = this._register(new ButtonGroup(rightSplit));
    toolbarRightGroup.addButton({ icon: Share, tooltip: $("panel.tooltip.export") }, () => {});
    toolbarRightGroup.addButton({ icon: FilePlus2, tooltip: $("panel.tooltip.import") }, () => modalProvider.open("import", { renderer: this._renderer }));
    toolbarRightGroup.addButton({ icon: Info, tooltip: $("panel.tooltip.about"), tooltipPosition: "top-left" }, () => modalProvider.open("about"));

    this._register(this._onSelectedObjectChange);
    this._register({ dispose: () => this._frames?.dispose() });
    this._switcherContainer = createElement("div", this);
    this._switcherContainer.classList.add("panel-switcher-container");

    // Context Menu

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
        action: () => modalProvider.open("manager", { objects: this._renderer.getObjects() })
      },
      {
        text: $("panel.ctx.about"),
        icon: Info,
        action: () => modalProvider.open("about")
      }
    ]));

    this._register(Settings.get().onDidChange(({ key, value }) => {
      if(key === "wallMode" && typeof value === "boolean") {
        this._wallModeSwitcher.value = value;
      }
    }));

    this._register(listen(document.body, "keydown", (e) => {
      if(
        e.isComposing
        || e.ctrlKey
        || e.metaKey
        || e.altKey
        || modalProvider.getCurrentModal()
      ) return;
      if(
        e.target instanceof HTMLElement
        && (e.target.isContentEditable || e.target.closest("input, textarea, select"))
      ) return;
      if(/^[1-9]$/.test(e.key)) this._switchers[Number(e.key) - 1]?.select();
    }));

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
    this._syncPause();
  }

  private _syncPause() {
    const paused = this._renderer.isPaused;
    this._pauseSwitcher.value = paused;
    this._pauseSwitcher.setIcon(paused ? Play : Pause);
    this._pauseSwitcher.setTooltip($(paused ? "panel.tooltip.unpause" : "panel.tooltip.pause"));
    this._stepButton.disabled = !paused;
  }

  public linkRenderer(renderer: Render) {
    if(this._renderer === renderer) return;
    this._frames?.dispose();
    this._renderer = renderer;
    this._syncPause();
    this._frames = renderer.onRender(({ fps }) => {
      this._fpsLabel.textContent = Settings.get().getValue("fps") ? `FPS: ${fps.toFixed(2)}` : "";
    });
  }

  public addObjectSwitcher(id: Tool, displayName: string, icon: IconNode, disabled = false, defaultValue = false) {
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
    if(defaultValue) this._selected = switcher;
    this._register(switcher.onDidChange(() => {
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
    }));
    this._switchers.push(switcher);
    return switcher;
  }

  public get onSelectedObjectChange() {
    return this._onSelectedObjectChange.event;
  }
}
