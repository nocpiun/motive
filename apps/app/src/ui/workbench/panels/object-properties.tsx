import type { SceneManager } from "@/simulator/scene/scene-manager";
import type { ObjectSettings, SceneObject } from "@/simulator/scene/scene-object";

import { Component, type ComponentLike, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";

import { numberField } from "./number-field";
import { objectFields } from "./object-fields";
import { PropertyGroup } from "./property-group";

type Label = Pick<ObjectSettings, "name" | "symbol">;
type PhysicalValues = (
  { mass: number, radius: number }
  | { mass: number, width: number, height: number }
);

const circleFields = {
  mass: objectFields.mass,
  radius: numberField($("workbench.radius"), "m", true)
};

const boxFields = {
  mass: objectFields.mass,
  width: numberField($("workbench.width"), "m", true),
  height: numberField($("workbench.height"), "m", true)
};

interface Components {
  x: number
  y: number
}

interface IObjectProperties extends IComponent<HTMLDivElement> {
  show(obj: SceneObject | null): void
  updateMotion(): void
}

export class ObjectProperties extends Component<HTMLDivElement> implements IObjectProperties {
  private readonly _label: PropertyGroup<Label>;
  private readonly _physical: PropertyGroup<PhysicalValues>;
  private _circle = true;
  private readonly _position: PropertyGroup<Components>;
  private readonly _velocity: PropertyGroup<Components>;
  private _selected?: SceneObject;

  public constructor(target: ComponentLike, private readonly _scenes: SceneManager) {
    super(<div className="wb-content"/> as HTMLDivElement, target, {});

    // Object Properties

    const { name, symbol } = objectFields;
    const validateName = (value: string) => {
      if(!value.trim()) return $("form.required");
      if(
        this._selected
        && _scenes.active?.objectNameTaken(this._selected, value)
      ) {
        return $("form.duplicate-name");
      }
      return null;
    };
    this._label = this._register(new PropertyGroup(
      this,
      $("workbench.objects"),
      { name: { ...name, validator: validateName }, symbol },
      { name: "", symbol: "" }
    ));
    this._physical = this._register(new PropertyGroup<PhysicalValues>(
      this,
      $("workbench.physical"),
      circleFields,
      { mass: 1, radius: .25 }
    ));

    // Motion

    this._position = this._vectorGroup("position", "m");
    this._velocity = this._vectorGroup("velocity", "m/s");

    // Event Listeners

    this._register(this._label.onSubmit((values) => {
      const obj = this._selected;
      if(!obj) return;
      const { name, symbol } = values;
      obj.applySettings({ ...obj.getSettings(), name: name.trim(), symbol });
    }));
    this._register(this._physical.onSubmit((values) => this._applyPhysical(values)));
  }

  private _vectorGroup(key: "position" | "velocity", unit: string) {
    const group = this._register(new PropertyGroup<Components>(
      this,
      $("workbench."+ key),
      { x: numberField("x", unit), y: numberField("y", unit) },
      { x: 0, y: 0 }
    ));
    this._register(group.onSubmit(({ x, y }) => {
      this._scenes.active?.setMotion(key, x, y);
    }));
    return group;
  }

  private _applyPhysical(values: PhysicalValues) {
    const scene = this._scenes.active;
    const obj = this._selected;
    if(!scene?.paused || !obj) return;

    if(values.mass !== obj.body.mass) {
      obj.applySettings({ ...obj.getSettings(), mass: values.mass });
    } else if("radius" in values) {
      scene.resizeSelected({ type: "circle", radius: values.radius });
    } else {
      const { width, height } = values;
      scene.resizeSelected({ type: "box", width, height });
    }
  }

  public show(obj: SceneObject | null) {
    this._element.hidden = !obj;
    this._selected = obj;
    if(!obj) return;

    // Geometry

    this._label.setValues({ name: obj.name, symbol: obj.symbol });
    const { shape, mass } = obj.body;
    const circle = shape.type === "circle";
    const values = (
      circle
      ? { mass, radius: shape.radius }
      : { mass, width: shape.width, height: shape.height }
    );
    if(this._circle !== circle) {
      this._circle = circle;
      this._physical.setFields(circle ? circleFields : boxFields, values);
    } else {
      this._physical.setValues(values);
    }
    this.updateMotion();

    // Playback Lock

    const locked = !this._scenes.active.paused;
    const hint = $("workbench.pause-to-edit");
    this._physical.setLocked(locked, hint);
    this._position.setLocked(locked, hint);
    this._velocity.setLocked(locked, hint);
  }

  public updateMotion() {
    if(!this._selected) return;

    const { position, velocity } = this._selected.body;
    this._position.setValues(position);
    this._velocity.setValues(velocity);
  }
}
