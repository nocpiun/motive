import { ChevronDown, createElement as createLucide } from "lucide";

import { Component, type ComponentLike, Form, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";
import { formMessages } from "@/ui/modal/form-messages";
import { settingsFields } from "@/ui/modal/settings-fields";

interface IPropertiesPanel extends IComponent {
  readonly header: HTMLHeadingElement
}

export class PropertiesPanel extends Component<HTMLElement, Record<string, never>> implements IPropertiesPanel {
  public readonly header = <h2>{$("workbench.properties")}</h2> as HTMLHeadingElement;

  public constructor(target: ComponentLike) {
    super(<section className="wb-panel wb-properties"/> as HTMLElement, target, {});

    // UI

    const content = <div className="wb-content"/> as HTMLDivElement;
    this._element.append(this.header, content);

    // Property Groups

    const settings = Settings.get();
    const {
      gravity,
      wallMode,
      friction,
      damping,
      stableVelocity
    } = settings.getValues();

    const environment = this._createGroup(content, $("settings.group.environment"));
    environment.registerList({
      gravity: settingsFields.gravity,
      wallMode: settingsFields.wallMode
    }, { gravity, wallMode });

    const ground = this._createGroup(content, $("workbench.ground"));
    ground.registerList({
      friction: settingsFields.friction,
      damping: settingsFields.damping,
      stableVelocity: settingsFields.stableVelocity
    }, { friction, damping, stableVelocity });

    // Settings Synchronization

    // Preview edits stay local. Only refresh a field when its real setting changes.
    this._register(settings.onDidChange(({ key, value }) => {
      environment.setValues({ [key]: value });
      ground.setValues({ [key]: value });
    }));
  }

  private _createGroup(target: HTMLElement, title: string) {
    const section = (
      <details open>
        <summary className="wb-row">
          {createLucide(ChevronDown)}
          {title}
        </summary>
      </details>
    ) as HTMLDetailsElement;

    target.append(section);
    return this._register(new Form(section, { messages: formMessages }));
  }
}
