import type { Bounds } from "@motive/physics";
import type { Environment } from "@/simulator/scene/environment";
import type { SceneManager } from "@/simulator/scene/scene-manager";

import { Component, type ComponentLike, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";
import { toastProvider } from "@/ui/toast";

import { environmentFields } from "./environment-fields";
import { numberField } from "./number-field";
import { ObjectProperties } from "./object-properties";
import { PropertyGroup } from "./property-group";

type SceneEnvironment = Pick<Environment, "gravity" | "wallMode">;
type Ground = Omit<Environment, keyof SceneEnvironment>;

interface IPropertiesPanel extends IComponent {
  readonly header: HTMLHeadingElement
  updateMotion(): void
}

export class PropertiesPanel extends Component<HTMLElement> implements IPropertiesPanel {
  public readonly header = <h2>{$("workbench.properties")}</h2> as HTMLHeadingElement;
  private readonly _content = <div className="wb-content"/> as HTMLDivElement;
  private readonly _environment: PropertyGroup<SceneEnvironment>;
  private readonly _ground: PropertyGroup<Ground>;
  private readonly _size: PropertyGroup<Bounds>;
  private readonly _object: ObjectProperties;

  public constructor(target: ComponentLike, private readonly _scenes: SceneManager) {
    super(<section className="wb-panel wb-properties"/> as HTMLElement, target, {});

    // UI

    this._element.append(this.header, this._content);
    const { environment, bounds } = _scenes.builtIn;
    const fields = environmentFields;
    this._environment = this._register(new PropertyGroup<SceneEnvironment>(
      this._content,
      $("settings.group.environment"),
      { gravity: fields.gravity, wallMode: fields.wallMode },
      environment
    ));

    this._ground = this._register(new PropertyGroup<Ground>(
      this._content,
      $("workbench.ground"),
      {
        friction: fields.friction,
        damping: fields.damping,
        stableVelocity: fields.stableVelocity
      },
      environment
    ));

    this._size = this._register(new PropertyGroup<Bounds>(
      this._content,
      $("workbench.dimensions"),
      {
        width: numberField($("workbench.width"), "m", true),
        height: numberField($("workbench.height"), "m", true)
      },
      bounds
    ));
    this._object = this._register(new ObjectProperties(this, _scenes));

    // Scene Updates

    this._register(this._environment.onSubmit((values) => {
      _scenes.active?.setEnvironment(values);
    }));
    this._register(this._ground.onSubmit((values) => {
      _scenes.active?.setEnvironment(values);
    }));
    this._register(this._size.onSubmit((values) => _scenes.active?.resize(values)));

    this._register(_scenes.onDidChange((change) => {
      if(
        change === "catalog"
        || change === "snapshots"
        || change === "tool"
        || change === "view"
      ) return;
      if(change === "overflow") {
        toastProvider.showTitleToast(
          $("workbench.dimensions"),
          $("workbench.does-not-fit"),
          4000,
          "danger"
        );
      }
      if(
        change === "objects"
        && !this._content.hidden
        && !_scenes.active?.selected
      ) return;
      this._sync();
    }));
    this._sync();
  }

  private _sync() {
    const scene = this._scenes.active;
    const obj = scene?.selected;
    this._content.hidden = !scene || !!obj;
    this._object.show(obj);
    if(!scene || obj) return;

    const { environment, readOnly } = scene;
    this._environment.setValues(environment);
    this._ground.setValues(environment);
    this._size.setValues(scene.bounds);
    this._environment.setLocked(readOnly);
    this._ground.setLocked(readOnly);
    this._size.setLocked(readOnly);
  }

  public updateMotion() {
    this._object.updateMotion();
  }
}
