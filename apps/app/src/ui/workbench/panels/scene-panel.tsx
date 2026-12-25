import { Folder, Layers, Minus } from "lucide";

import { Component, type ComponentLike, Tree } from "@motive/ui";
import { $ } from "@/common/i18n";
import { settingsFields } from "@/ui/modal/settings-fields";

export class ScenePanel extends Component<HTMLElement, Record<string, never>> {
  public constructor(target: ComponentLike) {
    const title = $("workbench.scene");
    const content = <div className="wb-content"/> as HTMLDivElement;
    super(
      <section className="wb-panel"><h2>{title}</h2>{content}</section> as HTMLElement,
      target,
      {}
    );

    this._register(new Tree(content, {
      ariaLabel: title,
      items: [{
        label: title + " 1",
        icon: Layers,
        current: true,
        collapsible: false,
        children: [
          { label: $("workbench.objects"), icon: Folder },
          {
            label: $("settings.group.environment"),
            expanded: true,
            children: [
              { label: $("workbench.gravity-field"), icon: settingsFields.gravity.icon },
              { label: $("workbench.ground"), icon: Minus },
              { label: settingsFields.wallMode.name, icon: settingsFields.wallMode.icon }
            ]
          }
        ]
      }]
    }));
  }
}
