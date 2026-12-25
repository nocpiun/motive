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
    objects: Map<PIXI.Container, CanvasObject>,
    remove: (obj: CanvasObject) => void,
    isPaused: () => boolean
  ) {
    super();
    const down = (e: PIXI.FederatedPointerEvent) => {
      const obj = objects.get(e.target);
      if(!obj || !this.enabled || e.button !== 0 || this._drag) return;
      const position = viewport.toWorld(e.global);
      obj.body.held = true;
      obj.body.velocity = Vector.Zero;
      obj.body.position = position;
      this._drag = {
        obj,
        pointerId: e.pointerId,
        lastPosition: position,
        lastTime: e.timeStamp,
        velocity: Vector.Zero
      };
    };
    const move = (e: PIXI.FederatedPointerEvent) => {
      const drag = this._drag;
      if(!drag || drag.pointerId !== e.pointerId) return;
      const position = viewport.toWorld(e.global);
      drag.obj.body.position = position;
      const elapsed = (e.timeStamp - drag.lastTime) / 1000;
      if(elapsed <= 0) return;
      drag.velocity = Vector.multiplyScalar(Vector.sub(position, drag.lastPosition), 1 / elapsed);
      drag.lastTime = e.timeStamp;
      drag.lastPosition = position;
    };
    const up = (e: PIXI.FederatedPointerEvent) => {
      const drag = this._drag;
      if(!drag || drag.pointerId !== e.pointerId) return;
      const body = drag.obj.body;
      if(!isPaused() && e.timeStamp - drag.lastTime < 100) body.velocity = drag.velocity;
      if(isPaused()) body.saveInitialState();
      this.cancel();
    };
    const open = (e: PIXI.FederatedPointerEvent) => {
      const obj = objects.get(e.target);
      if(!obj) return;
      this.cancel();
      modalProvider.open("object-settings", { obj, remove });
    };
    const cancel = () => this.cancel();
    stage.on("pointerdown", down).on("pointermove", move).on("pointerup", up).on("pointerupoutside", up).on("pointercancel", cancel).on("rightclick", open);
    this._register({
      dispose: () => {
        this.cancel();
        stage.off("pointerdown", down).off("pointermove", move).off("pointerup", up).off("pointerupoutside", up).off("pointercancel", cancel).off("rightclick", open);
      }
    });
  }

  public cancel(obj?: CanvasObject) {
    if(!this._drag || (obj && this._drag.obj !== obj)) return;
    this._drag.obj.body.held = false;
    this._drag = null;
  }
}
