import * as PIXI from "pixi.js";

import { Emitter, type Event } from "@motive/core";
import { katexItalic, katexRegular } from "@motive/fonts";
import { Component, type ComponentLike, type IComponent, listen } from "@motive/ui";
import { onDidChangeTheme } from "@/common/theme";

import "./canvas.css";

export type CanvasOptions = Record<string, never>;

const defaultOptions: CanvasOptions = { };

interface ICanvas extends IComponent {
  readonly ratio: number
  width: number
  height: number

  onLoad: Event<PIXI.Application>
  onResize: Event<void>
  onContextMenu: Event<MouseEvent>
}

export class Canvas extends Component<HTMLDivElement, CanvasOptions> implements ICanvas {
  private readonly _onLoad = this._register(new Emitter<PIXI.Application>());
  private readonly _onResize = this._register(new Emitter());
  private readonly _onContextMenu = this._register(new Emitter<MouseEvent>());

  private readonly _app = new PIXI.Application();
  public readonly ratio: number = window.devicePixelRatio || 1;

  private readonly _pixiOptions: Partial<PIXI.ApplicationOptions> = {
    antialias: true,
    resolution: this.ratio,
    autoDensity: true,
    resizeTo: this._element,
  };

  public constructor(target: ComponentLike, _options?: CanvasOptions) {
    super(
      <div className="motive-canvas-container"/> as HTMLDivElement,
      target,
      defaultOptions,
      _options
    );

    // Pixi Application

    if(import.meta.env.MODE !== "test") this._init();

    // Context Menu

    this._register(listen(this._element, "contextmenu", (event) => {
      event.preventDefault();
      this._onContextMenu.fire(event);
    }));
  }

  private async _init(): Promise<void> {
    const app = this._app;
    await app.init(this._pixiOptions);

    // Application Lifecycle

    const onResize = () => this._onResize.fire();

    // Late registration destroys Pixi immediately if the canvas closed during init.
    this._register({
      dispose: () => {
        app.renderer.off("resize", onResize);
        app.destroy(true, { children: true });
      }
    });
    if(this._isDisposed) return;

    // Canvas Background

    const syncBackground = () => {
      const { backgroundColor } = getComputedStyle(this._element);
      app.renderer.background.color = backgroundColor;
    };
    syncBackground();
    this._register(onDidChangeTheme(syncBackground));

    // Canvas Size

    this._element.appendChild(app.canvas);
    app.canvas.classList.add("motive-canvas");
    app.renderer.on("resize", onResize);
    this._observeSize();

    // Fonts

    PIXI.Assets.addBundle("fonts", {
      katexRegular: { src: katexRegular.src, data: { family: katexRegular.family } },
      katexItalic: { src: katexItalic.src, data: { family: katexItalic.family } }
    });
    await PIXI.Assets.loadBundle("fonts");
    if(this._isDisposed) return;

    // Pointer Events

    app.stage.interactive = true;
    this._onLoad.fire(app);
  }

  // Split panes can resize independently of the window.
  private _observeSize() {
    const observer = new ResizeObserver(() => {
      if(this._isDisposed) return;
      const { clientWidth, clientHeight } = this._element;
      if(!clientWidth || !clientHeight) return;

      const { width, height } = this._app.screen;
      if(clientWidth !== width || clientHeight !== height) {
        this._app.queueResize();
      }
    });

    observer.observe(this._element);
    this._register({ dispose: () => observer.disconnect() });
  }

  public get width() {
    return this._app.screen.width;
  }

  public get height() {
    return this._app.screen.height;
  }

  public get onLoad() {
    return this._onLoad.event;
  }

  public get onResize() {
    return this._onResize.event;
  }

  public get onContextMenu() {
    return this._onContextMenu.event;
  }
}
