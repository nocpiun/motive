import type * as PIXI from "pixi.js";
import type { Viewport } from "./render/viewport";
import type { Scene } from "./scene/scene";
import type { SceneManager } from "./scene/scene-manager";
import type { SceneObject } from "./scene/scene-object";

import { Disposable } from "@motive/core";
import { type Point, Vector } from "@motive/physics";

import { constrain } from "./scene/geometry";

interface Drag {
  obj: SceneObject
  start: Point
  offset: Vector
  lastPosition: Vector
  lastTime: number
  velocity: Vector
  originalVelocity: Vector
}

/** One set of stage listeners for the lifetime of the canvas. */
export class Interaction extends Disposable {
  private _pointerId?: number;
  private _pan?: Point;
  private _drag?: Drag;

  public constructor(
    stage: PIXI.Container,
    private readonly _scenes: SceneManager,
    private readonly _viewport: () => Viewport | undefined,
    private readonly _invalidate: () => void
  ) {
    super();

    const down = (event: PIXI.FederatedPointerEvent) => this._down(event);
    const move = (event: PIXI.FederatedPointerEvent) => this._move(event);
    const up = (event: PIXI.FederatedPointerEvent) => this._up(event);
    const cancel = () => this.cancel();

    stage.on("pointerdown", down);
    stage.on("pointermove", move);
    stage.on("pointerup", up);
    stage.on("pointerupoutside", up);
    stage.on("pointercancel", cancel);

    this._register({
      dispose: () => {
        this.cancel();
        stage.off("pointerdown", down);
        stage.off("pointermove", move);
        stage.off("pointerup", up);
        stage.off("pointerupoutside", up);
        stage.off("pointercancel", cancel);
      }
    });
  }

  public bind(element: HTMLElement) {
    const wheel = (event: WheelEvent) => {
      const view = this._viewport();
      if(!view || this._pointerId !== undefined) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      view.zoomAt(Math.exp(-delta * .0015), {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      });
      this._invalidate();
    };

    const mouseDown = (event: MouseEvent) => {
      if(event.button === 1) event.preventDefault();
    };
    const blur = () => this.cancel();

    element.addEventListener("mousedown", mouseDown);
    element.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("blur", blur);
    this._register({
      dispose: () => {
        element.removeEventListener("wheel", wheel);
        element.removeEventListener("mousedown", mouseDown);
        window.removeEventListener("blur", blur);
      }
    });
  }

  private _down(event: PIXI.FederatedPointerEvent) {
    const { active, tool } = this._scenes;
    const view = this._viewport();
    if(!active || !view || this._pointerId !== undefined) return;

    const { x, y } = event.global;
    if(event.button === 1 || (event.button === 0 && event.shiftKey)) {
      this._pointerId = event.pointerId;
      this._pan = { x, y };
      return;
    }
    if(event.button !== 0 || active.readOnly) return;

    const point = view.toWorld(event.global);
    const obj = active.hitTest(point);
    if(tool === "ball" || tool === "block") {
      if(obj || !this._inside(active, point)) return;
      const position = active.view.snap && !event.altKey ? view.snap(point) : point;
      active.add(tool, position);
      return;
    }

    active.select(obj ?? null);
    if(!obj) return;
    this._pointerId = event.pointerId;
    this._drag = {
      obj,
      start: { x, y },
      offset: Vector.sub(obj.body.position, point),
      lastPosition: obj.body.position,
      lastTime: event.timeStamp,
      velocity: Vector.Zero,
      originalVelocity: obj.body.velocity
    };
  }

  private _inside(scene: Scene, point: Point) {
    if(point.y < 0) return false;
    const { bounds } = scene.world;
    return !bounds || (point.x >= 0 && point.x <= bounds.width && point.y <= bounds.height);
  }

  private _move(event: PIXI.FederatedPointerEvent) {
    if(this._pointerId === undefined || this._pointerId !== event.pointerId) return;
    const view = this._viewport();
    if(!view) return;

    const { x, y } = event.global;
    if(this._pan) {
      view.pan(x - this._pan.x, y - this._pan.y);
      this._pan = { x, y };
      this._invalidate();
      return;
    }

    const drag = this._drag;
    const { body } = drag.obj;
    if(!body.held) {
      if(Math.hypot(x - drag.start.x, y - drag.start.y) < 4) return;
      drag.originalVelocity = body.velocity;
      body.held = true;
      if(!this._scenes.active.paused) body.velocity = Vector.Zero;
    }

    const point = Vector.add(view.toWorld(event.global), drag.offset);
    const snap = this._scenes.active.view.snap && !event.altKey;
    const target = snap ? view.snap(point) : point;
    const position = constrain(target, body.shape, this._scenes.active.world.bounds);
    body.position = position;

    const seconds = (event.timeStamp - drag.lastTime) / 1000;
    if(seconds <= 0) return;
    const displacement = Vector.sub(position, drag.lastPosition);
    drag.velocity = Vector.multiplyScalar(displacement, 1 / seconds);
    drag.lastTime = event.timeStamp;
    drag.lastPosition = position;
  }

  private _up(event: PIXI.FederatedPointerEvent) {
    if(this._pointerId !== event.pointerId) return;
    const drag = this._drag;
    this._clear();
    if(!drag?.obj.body.held) return;

    const recent = event.timeStamp - drag.lastTime < 100;
    const velocity = recent ? drag.velocity : Vector.Zero;
    drag.obj.body.velocity = this._scenes.active.paused ? drag.originalVelocity : velocity;
    drag.obj.finishDrag();
  }

  private _clear() {
    this._pointerId = undefined;
    this._drag = undefined;
    this._pan = undefined;
  }

  public cancel() {
    const drag = this._drag;
    this._clear();
    if(!drag?.obj.body.held) return;
    drag.obj.body.velocity = drag.originalVelocity;
    drag.obj.finishDrag();
  }
}
