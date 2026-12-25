import type { Canvas } from "@/ui/canvas/canvas";

import * as PIXI from "pixi.js";

import { Disposable, Emitter } from "@motive/core";
import { katexRegular } from "@motive/fonts";
import { Vector, World } from "@motive/physics";
import { Settings } from "@/common/settings";
import { Interaction } from "@/simulator/interaction";
import { CanvasObject, type ObjectType } from "@/simulator/object";
import { Simulation } from "@/simulator/simulation";

import { colors } from "./colors";
import { Viewport } from "./viewport";

/** Connect the Pixi frame clock and UI to the simulation. Drawing never advances physics. */
export class Render extends Disposable {
  public readonly simulation = new Simulation(new World({ ground: true }));
  public readonly container = new PIXI.Container();
  private readonly _objects = new Map<PIXI.Container, CanvasObject>();
  private readonly _onRender = this._register(new Emitter<{ fps: number }>());
  private readonly _ground = new PIXI.Graphics();
  private _debug?: PIXI.Text;
  private _viewport: Viewport;
  private _interaction: Interaction;
  private _mouseMode = false;

  public constructor(public readonly canvas: Canvas) {
    super();
    this._register(canvas.onLoad((app) => this._init(app)));
  }

  private _init(app: PIXI.Application) {
    const { canvas } = this;
    this._viewport = new Viewport(canvas.width, canvas.height);
    app.stage.hitArea = app.screen;
    app.stage.addChild(this.container);
    this.container.addChild(this._ground);

    if(import.meta.env.DEV && import.meta.env.MODE !== "test") {
      this._debug = new PIXI.Text({
        style: {
          fontFamily: katexRegular.family,
          fontSize: 18,
          fill: colors.black
        }
      });
      this._debug.position.set(10, 10);
      this.container.addChild(this._debug);
    }

    this._interaction = this._register(new Interaction(
      app.stage,
      this._viewport,
      this._objects,
      (obj) => this.deleteObject(obj),
      () => this.isPaused
    ));
    this._interaction.enabled = this._mouseMode;

    this._applySettings();
    this._register(Settings.get().onDidChange(() => this._applySettings()));
    this._register(canvas.onResize(() => {
      this._viewport.resize(canvas.width, canvas.height);
      this._drawGround();
      this.draw();
    }));

    this._initTicker(app.ticker);
  }

  private _initTicker(ticker: PIXI.Ticker) {
    let suspended = false;
    const onVisibilityChange = () => {
      suspended = true;
      this._interaction.cancel();
    };

    const tick = () => {
      // Pixi's deltaTime is scaled to 60 FPS. The simulation uses real seconds.
      if(!suspended && !document.hidden) {
        this.simulation.advance(ticker.elapsedMS / 1000);
      }

      suspended = false;
      this.draw();
      this._onRender.fire({ fps: ticker.FPS });
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    ticker.add(tick);
    this._register({
      dispose: () => {
        document.removeEventListener("visibilitychange", onVisibilityChange);
        ticker.remove(tick);
      }
    });
  }

  private _applySettings() {
    const settings = Settings.get();
    const world = this.simulation.world;
    world.gravity = settings.getValue("gravity");
    world.friction = settings.getValue("friction");
    world.groundRestitution = settings.getValue("damping");
    world.bounceThreshold = settings.getValue("stableVelocity");
    world.bounds = settings.getValue("wallMode") ? this._viewport.bounds : null;
    this._drawGround();
  }

  private _drawGround() {
    const { bottom, left, scale, bounds } = this._viewport;
    const width = this.canvas.width;
    const ground = this._ground.clear();
    ground.moveTo(0, bottom).lineTo(width, bottom).stroke({ width: 4, color: colors.black });
    for(let x = 0; x <= width; x += 10) {
      ground.moveTo(x, bottom).lineTo(x - 9, bottom + 9);
    }
    ground.stroke({ width: 2, color: colors.black });

    // After a resize the experiment can occupy only part of the screen.
    const top = bottom - bounds.height * scale;
    if(this.simulation.world.bounds && (left > 1 || top > 1)) {
      ground.moveTo(left, bottom)
        .lineTo(left, top)
        .lineTo(width - left, top)
        .lineTo(width - left, bottom)
        .stroke({ width: 1, color: colors.gray });
    }
  }

  public get isPaused() {
    return this.simulation.paused;
  }

  public get isMouseMode() {
    return this._mouseMode;
  }

  public addObject(
    type: ObjectType,
    x: number,
    y: number,
    mass = 1,
    velocity = Vector.Zero
  ) {
    const position = this._viewport.toWorld({ x, y });
    const body = this.simulation.world.addBody({
      position,
      mass,
      velocity,
      shape: (
        type === "ball"
        ? { type: "circle", radius: .25 }
        : { type: "box", width: .5, height: .5 }
      )
    });
    const obj = new CanvasObject(body);
    this._objects.set(obj.obj, obj);
    this.container.addChild(obj.obj);
    obj.draw(x, y, this._viewport.scale);
    return obj;
  }

  public deleteObject(obj: CanvasObject) {
    if(!this._objects.delete(obj.obj)) return;
    this._interaction.cancel(obj);
    this.simulation.world.removeBody(obj.body);
    obj.dispose();
  }

  public clearObjects() {
    for(const obj of this._objects.values()) {
      this.deleteObject(obj);
    }
    this.simulation.reset();
  }

  public refresh() {
    this._interaction?.cancel();
    this.simulation.reset();
    this.draw();
  }

  public pause() {
    this.simulation.paused = true;
  }

  public unpause() {
    this.simulation.paused = false;
  }

  public step() {
    if(!this.isPaused) return;
    this.simulation.step();
    this.draw();
  }

  public setMouseMode(enabled: boolean) {
    this._mouseMode = enabled;
    if(this._interaction) {
      this._interaction.enabled = enabled;
      if(!enabled) this._interaction.cancel();
    }
  }

  public getObjects() {
    return Array.from(this._objects.values());
  }

  public draw() {
    for(const obj of this._objects.values()) {
      const { x, y } = this._viewport.toScreen(obj.body.position);
      obj.draw(x, y, this._viewport.scale);
    }
    if(this._debug) {
      const info = ["Objects: "+ this._objects.size];
      if(this.isMouseMode) info.push("MouseMode");
      if(this.simulation.world.bounds) info.push("WallMode");
      this._debug.text = info.join("\n");
    }
  }

  public get onRender() {
    return this._onRender.event;
  }

  public override dispose() {
    if(this._isDisposed) return;
    this.clearObjects();
    super.dispose();
    this.container.destroy({ children: true });
  }
}
