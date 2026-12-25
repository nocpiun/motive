import { Folder, Layers, Minus } from "lucide";

import {
  Component,
  type ComponentLike,
  type IComponent,
  Tree,
  type TreeItem
} from "@motive/ui";
import { $ } from "@/common/i18n";
import { settingsFields } from "@/ui/modal/settings-fields";

interface IScenePanel extends IComponent {
  readonly element: HTMLElement
}

export class ScenePanel extends Component<HTMLElement, Record<string, never>> implements IScenePanel {
  public constructor(target: ComponentLike) {
    const title = $("workbench.scene");
    const content = <div className="wb-content"/> as HTMLDivElement;

    super(
      <section className="wb-panel">
        <h2>{title}</h2>
        {content}
      </section> as HTMLElement,
      target,
      {}
    );

    const environment: TreeItem = {
      label: $("settings.group.environment"),
      expanded: true,
      children: [
        {
          label: $("workbench.gravity-field"),
          icon: settingsFields.gravity.icon
        },
        { label: $("workbench.ground"), icon: Minus },
        {
          label: settingsFields.wallMode.name,
          icon: settingsFields.wallMode.icon
        }
      ]
    };

    this._register(new Tree(content, {
      ariaLabel: title,
      items: [{
        label: title + " 1",
        icon: Layers,
        current: true,
        collapsible: false,
        children: [
          { label: $("workbench.objects"), icon: Folder },
          environment
        ]
      }]
    }));
  }
}
