import type * as PIXI from "pixi.js";
import type { Viewport } from "./render/viewport";
import type { CanvasObject } from "./object";

import { Disposable } from "@motive/core";
import { Vector } from "@motive/physics";
import { modalProvider } from "@/ui/modal/modal-provider";

interface Drag {
  obj: CanvasObject
  pointerId: number
  lastPosition: Vector
  lastTime: number
  velocity: Vector
}

/** One set of stage listeners for the lifetime of the canvas. */
export class Interaction extends Disposable {
  public enabled = false;
  private _drag: Drag | null = null;

  public constructor(
    stage: PIXI.Container,
    viewport: Viewport,
    findObject: (target: PIXI.Container) => CanvasObject | undefined,
    remove: (obj: CanvasObject) => void,
    isPaused: () => boolean
  ) {
    super();

    const down = (event: PIXI.FederatedPointerEvent) => {
      const obj = findObject(event.target);
      if(!obj || !this.enabled || event.button !== 0 || this._drag) return;
      this._startDrag(obj, viewport.toWorld(event.global), event);
    };
    const move = (event: PIXI.FederatedPointerEvent) => {
      if(!this._drag || this._drag.pointerId !== event.pointerId) return;
      this._moveDrag(viewport.toWorld(event.global), event.timeStamp);
    };
    const up = (event: PIXI.FederatedPointerEvent) => {
      if(!this._drag || this._drag.pointerId !== event.pointerId) return;
      this._endDrag(event.timeStamp, isPaused());
    };
    const cancel = () => this.cancel();

    const open = (event: PIXI.FederatedPointerEvent) => {
      const obj = findObject(event.target);
      if(!obj) return;

      this.cancel();
      modalProvider.open("object-settings", { obj, remove });
    };

    stage.on("pointerdown", down);
    stage.on("pointermove", move);
    stage.on("pointerup", up);
    stage.on("pointerupoutside", up);
    stage.on("pointercancel", cancel);
    stage.on("rightclick", open);

    this._register({
      dispose: () => {
        this.cancel();
        stage.off("pointerdown", down);
        stage.off("pointermove", move);
        stage.off("pointerup", up);
        stage.off("pointerupoutside", up);
        stage.off("pointercancel", cancel);
        stage.off("rightclick", open);
      }
    });
  }

  private _startDrag(
    obj: CanvasObject,
    position: Vector,
    event: PIXI.FederatedPointerEvent
  ) {
    obj.body.held = true;
    obj.body.velocity = Vector.Zero;
    obj.body.position = position;

    this._drag = {
      obj,
      pointerId: event.pointerId,
      lastPosition: position,
      lastTime: event.timeStamp,
      velocity: Vector.Zero
    };
  }

  private _moveDrag(position: Vector, time: number) {
    const drag = this._drag;
    drag.obj.body.position = position;

    const seconds = (time - drag.lastTime) / 1000;
    if(seconds <= 0) return;

    const displacement = Vector.sub(position, drag.lastPosition);
    drag.velocity = Vector.multiplyScalar(displacement, 1 / seconds);
    drag.lastTime = time;
    drag.lastPosition = position;
  }

  private _endDrag(time: number, paused: boolean) {
    const { obj, lastTime, velocity } = this._drag;
    if(paused) {
      obj.body.saveInitialState();
    } else if(time - lastTime < 100) {
      obj.body.velocity = velocity;
    }
    this.cancel();
  }

  public cancel(obj?: CanvasObject) {
    if(!this._drag || (obj && this._drag.obj !== obj)) return;
    this._drag.obj.body.held = false;
    this._drag = null;
  }
}
