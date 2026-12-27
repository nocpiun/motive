import type { Event } from "@motive/core";

import { createElement as createLucide, Layers, X } from "lucide";

import { Button, Component, type ComponentLike, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";

export interface SceneTabOptions {
  scene: number
  panelId: string
}

interface ISceneTab extends IComponent<HTMLDivElement> {
  readonly scene: number
  readonly label: HTMLButtonElement
  selected: boolean

  onClose: Event<MouseEvent>
}

export function sceneName(scene: number) {
  return $("workbench.scene") + " " + scene;
}

export class SceneTab extends Component<HTMLDivElement, SceneTabOptions> implements ISceneTab {
  public readonly label: HTMLButtonElement;
  private readonly _close: Button;

  public constructor(target: ComponentLike, options: SceneTabOptions) {
    super(
      <div className="scene-tab" role="presentation"/> as HTMLDivElement,
      target,
      options
    );

    // Tab Label

    const name = sceneName(options.scene);
    const icon = createLucide(Layers);
    icon.setAttribute("aria-hidden", "true");
    this.label = (
      <button
        type="button"
        role="tab"
        id={options.panelId + "-tab-" + options.scene}
        aria-controls={options.panelId}>
        {icon}
        {name}
      </button>
    ) as HTMLButtonElement;
    this._element.append(this.label);

    // Close Button

    const close = $("common.close") + " " + name;
    this._close = this._register(new Button(this, {
      icon: X,
      size: "small",
      variant: "ghost",
      ariaLabel: close
    }));
    this._close.element.title = close;
    this.selected = false;
  }

  public get scene() {
    return this._options.scene;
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
