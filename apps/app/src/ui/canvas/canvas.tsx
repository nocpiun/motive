import * as PIXI from "pixi.js";
import { ArrowRightFromLine, MoveUpRight, RotateCw } from "lucide";

import { Emitter, type Event } from "@motive/core";
import { katexItalic, katexRegular } from "@motive/fonts";
import { Component, type ComponentLike, contextMenuProvider, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";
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
  onClick: Event<PIXI.FederatedPointerEvent>
  onRefresh: Event<void>
}

export class Canvas extends Component<HTMLDivElement, CanvasOptions> implements ICanvas {
  private readonly _onLoad = this._register(new Emitter<PIXI.Application>());
  private readonly _onResize = this._register(new Emitter());
  private readonly _onClick = this._register(new Emitter<PIXI.FederatedPointerEvent>());
  private readonly _onRefresh = this._register(new Emitter());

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

    this._register(contextMenuProvider.registerContextMenu(this, [
      {
        text: $("canvas.ctx.refresh"),
        icon: RotateCw,
        action: () => this._onRefresh.fire()
      },
      { separator: true },
      {
        text: $("canvas.ctx.vector"),
        icon: MoveUpRight,
        subItems: [
          {
            text: $("canvas.ctx.vector.velocity"),
            icon: MoveUpRight,
          },
          {
            text: $("canvas.ctx.vector.force"),
            icon: ArrowRightFromLine,
          }
        ]
      }
    ]));
  }

  private async _init(): Promise<void> {
    const app = this._app;
    await app.init(this._pixiOptions);

    // Application Lifecycle

    const onResize = () => this._onResize.fire();
    const onClick = (event: PIXI.FederatedPointerEvent) => this._onClick.fire(event);

    // Late registration destroys Pixi immediately if the canvas closed during init.
    this._register({
      dispose: () => {
        app.renderer.off("resize", onResize);
        app.stage.off("click", onClick);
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
    app.stage.on("click", onClick);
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

  public get onClick() {
    return this._onClick.event;
  }

  public get onRefresh() {
    return this._onRefresh.event;
  }
}
