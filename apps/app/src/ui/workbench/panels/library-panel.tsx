import type { SceneManager } from "@/simulator/scene/scene-manager";
import type { ObjectType } from "@/simulator/scene/scene-object";

import { Component, type ComponentLike, type IComponent, Switcher } from "@motive/ui";
import { $ } from "@/common/i18n";
import { objectTools } from "@/ui/object-tools";

interface ILibraryPanel extends IComponent {
  readonly header: HTMLHeadingElement
}

export class LibraryPanel extends Component<HTMLElement> implements ILibraryPanel {
  public readonly header = <h2>{$("workbench.library")}</h2> as HTMLHeadingElement;

  public constructor(target: ComponentLike, scenes: SceneManager) {
    super(<section className="wb-panel wb-library"/> as HTMLElement, target, {});

    // Object Tools

    const content = <div className="wb-content"/> as HTMLDivElement;
    this._element.append(this.header, content);

    const tools = new Map<ObjectType, Switcher>();
    for(const { id, icon, disabled } of objectTools) {
      const button = this._register(new Switcher(content, {
        text: $("obj."+ id),
        icon,
        size: "small",
        variant: "ghost",
        disabled
      }));
      button.element.classList.add("wb-row");
      if(id !== "ball" && id !== "block") {
        button.element.setAttribute("aria-disabled", "true");
        continue;
      }
      tools.set(id, button);
      this._register(button.onDidChange(() => {
        scenes.tool = id;
        button.value = true;
      }));
    }

    // Scene Selection

    const sync = () => {
      const { active, tool } = scenes;
      const locked = !active || active.readOnly;
      for(const [id, button] of tools) {
        button.value = !locked && tool === id;
        button.disabled = locked;
        button.element.setAttribute("aria-disabled", String(locked));
      }
    };
    this._register(scenes.onDidChange((change) => {
      if(change === "tool" || change === "active") sync();
    }));
    sync();
  }
}
