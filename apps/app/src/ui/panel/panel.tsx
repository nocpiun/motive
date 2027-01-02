import type { Scene } from "@/simulator/scene/scene";
import type { SceneManager } from "@/simulator/scene/scene-manager";
import type { ObjectType } from "@/simulator/scene/scene-object";

import {
  Boxes,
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
import { $ } from "@/common/i18n";
import { modalProvider } from "@/ui/modal/modal-provider";
import { objectTools } from "@/ui/object-tools";

import "./panel.css";

interface IPanel extends IComponent {
  onRevealScene: Event<void>
  onImport: Event<void>
}

export class Panel extends Component<HTMLDivElement> implements IPanel {
  private readonly _onRevealScene = this._register(new Emitter<void>());
  private readonly _onImport = this._register(new Emitter<void>());

  private _select: Switcher;
  private _wall: Switcher;
  private _reset: Button;
  private _step: Button;
  private _pause: Switcher;
  private readonly _tools = new Map<ObjectType, Switcher>();
  private _autoPaused?: Scene;

  public constructor(target: ComponentLike, private readonly _scenes: SceneManager) {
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
    this._createTools();
    this._sync();

    // Context Menu

    this._initContextMenu();

    // Event Listeners

    this._initListeners();
  }

  public get onRevealScene() {
    return this._onRevealScene.event;
  }

  public get onImport() {
    return this._onImport.event;
  }

  private _createControls(target: HTMLElement) {
    const group = this._register(new ButtonGroup(target));
    const scenes = this._scenes;

    group.addButton({
      icon: SettingsIcon,
      tooltip: $("panel.tooltip.settings")
    }, () => modalProvider.open("settings"));

    group.addButton({
      icon: Boxes,
      tooltip: $("workbench.show-tree")
    }, () => this._onRevealScene.fire());

    this._select = group.addSwitcher({
      icon: MousePointer2,
      tooltip: $("workbench.select")
    }, (active) => {
      const scene = scenes.active;
      if(scene) scene.tool = active ? "select" : scene.placementTool;
    });

    this._wall = group.addSwitcher({
      icon: BrickWall,
      tooltip: $("panel.tooltip.wall")
    }, (active) => scenes.active?.setEnvironment({ wallMode: active }));

    this._reset = group.addButton({
      icon: RotateCw,
      tooltip: $("panel.tooltip.refresh")
    }, () => scenes.active?.reset());

    this._pause = group.addSwitcher({
      icon: Pause,
      tooltip: $("panel.tooltip.pause")
    }, (paused) => {
      if(scenes.active) scenes.active.paused = paused;
    });

    this._step = group.addButton({
      icon: StepForward,
      tooltip: $("panel.tooltip.step")
    }, () => scenes.active?.step());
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
    }, () => this._onImport.fire());

    group.addButton({
      icon: Info,
      tooltip: $("panel.tooltip.about"),
      tooltipPosition: "top-left"
    }, () => modalProvider.open("about"));
  }

  private _createTools() {
    const container = createElement("div", this);
    container.className = "panel-switcher-container";

    for(const { id, icon, disabled } of objectTools) {
      const button = this._register(new Switcher(container, {
        id: "btn.obj."+ id,
        text: $("obj."+ id),
        icon,
        disabled,
        contextMenuItems: [
          {
            text: $("panel.button.ctx.select"),
            action: () => button.select()
          }
        ]
      }));
      if(id !== "ball" && id !== "block") continue;

      this._tools.set(id, button);
      this._register(button.onDidChange(() => {
        this._scenes.tool = id;
        button.value = true;
      }));
    }
  }

  private _initContextMenu() {
    this._register(contextMenuProvider.registerContextMenu(this, [
      {
        text: $("panel.ctx.refresh"),
        icon: RotateCw,
        action: () => this._scenes.active?.reset()
      },
      {
        text: $("panel.ctx.clear"),
        action: () => this._scenes.active?.clear()
      },
      { separator: true },
      {
        text: $("panel.ctx.settings"),
        icon: SettingsIcon,
        action: () => modalProvider.open("settings")
      },
      {
        text: $("workbench.show-tree"),
        icon: Boxes,
        action: () => this._onRevealScene.fire()
      },
      {
        text: $("panel.ctx.about"),
        icon: Info,
        action: () => modalProvider.open("about")
      }
    ]));
  }

  private _initListeners() {

    // Scene Controls

    this._register(this._scenes.onDidChange((change) => {
      if(
        change === "objects"
        || change === "selection"
        || change === "snapshots"
      ) return;
      this._sync();
    }));

    // Keyboard Shortcuts

    this._register(listen(document.body, "keydown", (event) => {
      if(
        event.isComposing
        || event.ctrlKey
        || event.metaKey
        || event.altKey
        || this._element.closest("[inert]")
        || modalProvider.getCurrentModal()
      ) return;
      if(
        event.target instanceof HTMLElement
        && (event.target.isContentEditable || event.target.closest("input, textarea, select"))
      ) return;

      const tool = objectTools[Number(event.key) - 1]?.id;
      if(tool === "ball" || tool === "block") this._tools.get(tool).select();
    }));

    // Modal Auto-Pause

    this._register(modalProvider.onModalOpen(() => {
      const scene = this._scenes.active;
      if(!scene || scene.paused) return;
      this._autoPaused = scene;
      scene.paused = true;
    }));
    this._register(modalProvider.onModalClose(() => {
      if(!this._autoPaused || modalProvider.getCurrentModal()) return;
      this._autoPaused.paused = false;
      this._autoPaused = undefined;
    }));
  }

  private _sync() {
    const { active, tool } = this._scenes;
    const locked = !active || active.readOnly;
    const frozen = !active || active.template;
    const paused = !!active?.paused;

    this._wall.value = !!active?.environment.wallMode;
    this._wall.disabled = locked;
    this._reset.disabled = frozen;
    this._step.disabled = frozen || !paused;
    this._pause.disabled = frozen;
    this._pause.value = paused;
    this._pause.setIcon(paused ? Play : Pause);
    const tooltip = paused ? "panel.tooltip.unpause" : "panel.tooltip.pause";
    this._pause.setTooltip($(tooltip));

    this._select.disabled = locked;
    this._select.value = tool === "select";
    for(const [id, button] of this._tools) {
      button.value = id === tool && !locked;
      button.disabled = locked;
    }
  }
}
