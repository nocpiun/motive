import type { Point } from "@motive/physics";
import type { SceneManager } from "@/simulator/scene/scene-manager";

import { Component, type ComponentLike, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";
import { formatMeasurement as format } from "@/ui/measurement";

function components(point: Point, unit: string) {
  return `(${format(point.x)}, ${format(point.y)}) ${unit}`;
}

interface IObservationPanel extends IComponent {
  update(): void
}

export class ObservationPanel extends Component<HTMLElement> implements IObservationPanel {
  private readonly _time = <dd /> as HTMLElement;
  private readonly _position = <dd /> as HTMLElement;
  private readonly _velocity = <dd /> as HTMLElement;
  private readonly _speed = <dd /> as HTMLElement;
  private readonly _acceleration = <dd /> as HTMLElement;

  public constructor(target: ComponentLike, private readonly _scenes: SceneManager) {
    super(<section className="wb-panel wb-observation"/> as HTMLElement, target, {});

    // UI

    this._element.append(
      <h2>{$("workbench.observation")}</h2>,
      <dl className="wb-content">
        <dt>{$("workbench.time")}</dt>
        {this._time}
        <dt>{$("workbench.position")}</dt>
        {this._position}
        <dt>{$("workbench.velocity")}</dt>
        {this._velocity}
        <dt>{$("workbench.speed")}</dt>
        {this._speed}
        <dt>{$("workbench.acceleration")}</dt>
        {this._acceleration}
      </dl>
    );
    this.update();

    // Event Listeners

    this._register(_scenes.onDidChange(() => this.update()));
  }

  public update() {
    const { active } = this._scenes;
    const body = active?.selected?.body;
    this._time.textContent = active ? format(active.world.time) + " s" : "—";
    this._position.textContent = body ? components(body.position, "m") : "—";
    this._velocity.textContent = body ? components(body.velocity, "m/s") : "—";
    this._speed.textContent = body ? format(body.velocity.length) + " m/s" : "—";
    this._acceleration.textContent = body ? components(body.acceleration, "m/s²") : "—";
  }
}
