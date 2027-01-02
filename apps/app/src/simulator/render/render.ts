import type { Point } from "@motive/physics";
import type { Canvas } from "@/ui/canvas/canvas";
import type { EditorChange, SceneManager } from "../scene/scene-manager";

import * as PIXI from "pixi.js";

import { Disposable, Emitter } from "@motive/core";
import { isDarkMode, onDidChangeTheme } from "@/common/theme";

import { Interaction } from "../interaction";
import { type CanvasColors, darkColors, lightColors } from "./colors";
import { Guides } from "./guides";
import { RenderScene } from "./scene";

/** One Pixi clock drives the active scene only. Display changes never step the world. */
export class Render extends Disposable {
  public readonly container = new PIXI.Container();

  private readonly _onRender = this._register(new Emitter<{ fps: number }>());
  private readonly _onDidZoom = this._register(new Emitter<number | null>());
  private readonly _views = new Map<number, RenderScene>();
  private readonly _guides = new Guides();
  private _colors: CanvasColors;
  private _interaction: Interaction;
  private _current?: RenderScene;

  public constructor(
    public readonly canvas: Canvas,
    private readonly _scenes: SceneManager
  ) {
    super();
    this.container.addChild(this._guides.background, this._guides.rulers);
    this._register(canvas.onLoad((app) => this._init(app)));
  }

  public get onRender() {
    return this._onRender.event;
  }

  public get onDidZoom() {
    return this._onDidZoom.event;
  }

  public get current() {
    return this._current;
  }

  private _init(app: PIXI.Application) {
    this._colors = isDarkMode() ? darkColors : lightColors;
    app.stage.hitArea = app.screen;
    app.stage.addChild(this.container);
    this._showActive();

    this._interaction = this._register(new Interaction(
      app.stage,
      this._scenes,
      () => this._current?.viewport,
      () => this._redraw()
    ));
    this._interaction.bind(this.canvas.element);

    this._register(this._scenes.onDidChange((change) => this._sync(change)));
    this._register(this._scenes.onDidFocus((obj) => {
      this._current?.viewport.focus(obj.body.position);
      this._redraw();
    }));
    this._register(onDidChangeTheme((dark) => {
      this._colors = dark ? darkColors : lightColors;
      for(const scene of this._views.values()) {
        scene.setColors(this._colors);
      }
      this._redraw();
    }));
    this._register(this.canvas.onResize(() => {
      this._current?.viewport.resize(this.canvas.width, this.canvas.height);
      this._redraw();
    }));
    this._initTicker(app.ticker);
  }

  private _showActive() {
    this._interaction?.cancel();
    this._current?.layer.removeFromParent();
    this._current = undefined;

    const { active } = this._scenes;
    this.container.visible = !!active;
    if(!active) {
      this._onDidZoom.fire(null);
      return;
    }

    const { width, height } = this.canvas;
    let view = this._views.get(active.id);
    if(!view) {
      view = new RenderScene(active, width, height, this._colors);
      this._views.set(active.id, view);
    }

    this._current = view;
    this.container.addChildAt(view.layer, 1);
    view.viewport.resize(width, height);
    view.sync();
    this._redraw();
  }

  private _sync(change: EditorChange) {
    if(change === "active") {
      this._showActive();
      return;
    }
    if(change === "catalog") {
      for(const [id, view] of this._views) {
        if(this._scenes.get(id)) continue;
        view.dispose();
        this._views.delete(id);
      }
      return;
    }

    const view = this._current;
    if(!view) return;
    switch(change) {
      case "tool":
        this._interaction.cancel();
        break;
      case "restore":
      case "environment":
        this._interaction.cancel();
        view.sync();
        this._redraw();
        break;
      case "view":
        this._redraw();
        break;
      case "objects":
        view.sync();
        view.draw();
        break;
      case "selection":
      case "step":
        view.draw();
        break;
    }
  }

  private _initTicker(ticker: PIXI.Ticker) {
    let suspended = false;
    const onVisibilityChange = () => {
      suspended = true;
      this._interaction.cancel();
    };
    const tick = () => {
      const scene = this._current;
      if(scene && !suspended && !document.hidden) {
        // Pixi's deltaTime is scaled to 60 FPS. Simulation uses real seconds.
        scene.scene.simulation.advance(ticker.elapsedMS / 1000);
        scene.draw();
      }
      suspended = false;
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

  public zoom(factor: number, anchor?: Point) {
    this._current?.viewport.zoomAt(factor, anchor);
    this._redraw();
  }

  public fit() {
    this._current?.viewport.fit();
    this._redraw();
  }

  private _redraw() {
    if(!this._current) return;
    const { viewport, scene } = this._current;
    this._guides.draw(viewport, scene, this._colors);
    this._current.draw();
    this._onDidZoom.fire(viewport.zoom);
  }

  public override dispose() {
    if(this._isDisposed) return;
    super.dispose();
    for(const view of this._views.values()) {
      view.dispose();
    }
    this._views.clear();
    this.container.destroy({ children: true });
  }
}
