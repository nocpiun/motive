import type { Event } from "@motive/core";
import type { Scene } from "@/simulator/scene/scene";

import { createElement as createLucide, Layers, LayoutTemplate, X } from "lucide";

import { Button, Component, type ComponentLike, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";

export interface SceneTabOptions {
  scene: Scene
  panelId: string
}

interface ISceneTab extends IComponent<HTMLDivElement> {
  readonly scene: number
  readonly label: HTMLButtonElement
  selected: boolean
  updateLabel(dirty: boolean): void

  onClose: Event<MouseEvent>
}

export class SceneTab extends Component<HTMLDivElement, SceneTabOptions> implements ISceneTab {
  public readonly label: HTMLButtonElement;
  private readonly _close: Button;
  private readonly _name = <span /> as HTMLSpanElement;

  public constructor(target: ComponentLike, options: SceneTabOptions) {
    super(
      <div className="scene-tab" role="presentation"/> as HTMLDivElement,
      target,
      options
    );

    // Tab Label

    const icon = createLucide(options.scene.template ? LayoutTemplate : Layers);
    icon.setAttribute("aria-hidden", "true");
    this.label = (
      <button
        type="button"
        role="tab"
        id={options.panelId + "-tab-" + options.scene.id}
        aria-controls={options.panelId}>
        {icon}
        {this._name}
      </button>
    ) as HTMLButtonElement;
    this._element.append(this.label);

    // Close Button

    this._close = this._register(new Button(this, {
      icon: X,
      size: "small",
      variant: "ghost",
      ariaLabel: $("common.close")
    }));
    this.updateLabel();
    this.selected = false;
  }

  public get scene() {
    return this._options.scene.id;
  }

  public updateLabel(dirty = false) {
    const { name } = this._options.scene;
    const close = $("common.close") + " " + name;
    this._name.textContent = name;
    this.label.toggleAttribute("data-dirty", dirty);
    this.label.title = dirty ? name + " · " + $("workbench.unsaved") : name;
    this._close.element.title = close;
    this._close.element.setAttribute("aria-label", close);
  }

  public get selected() {
    return this.label.getAttribute("aria-selected") === "true";
  }

  public set selected(selected: boolean) {
    this.label.setAttribute("aria-selected", String(selected));
    this.label.tabIndex = selected ? 0 : -1;
    this._close.element.tabIndex = this.label.tabIndex;
  }

  public get onClose() {
    return this._close.onClick;
  }
}
