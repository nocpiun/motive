import * as PIXI from "pixi.js";
import { ArrowRightFromLine, MoveUpRight, RotateCw } from "lucide";

import { Emitter, type Event } from "@motive/core";
import { katexItalic, katexRegular } from "@motive/fonts";
import { Component, type ComponentLike, contextMenuProvider, type IComponent } from "@motive/ui";
import { $ } from "@/common/i18n";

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
  // events
  private _onLoad = new Emitter<PIXI.Application>();
  private _onResize = new Emitter();
  private _onClick = new Emitter<PIXI.FederatedPointerEvent>();
  private _onRefresh = new Emitter();

  private readonly _app = new PIXI.Application();
  public readonly ratio: number = window.devicePixelRatio || 1;

  private readonly _pixiOptions: Partial<PIXI.ApplicationOptions> = {
    backgroundColor: 0xffffff,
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

    this._register(this._onLoad);
    this._register(this._onResize);
    this._register(this._onClick);
    this._register(this._onRefresh);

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

    this._element.appendChild(app.canvas);
    app.canvas.classList.add("motive-canvas");
    app.renderer.on("resize", onResize);

    // Pixi's resizeTo handles window resizes, but split panes can resize independently.
    const observer = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = this._element;
      if(!clientWidth || !clientHeight) return;
      if(clientWidth !== app.screen.width || clientHeight !== app.screen.height) app.queueResize();
    });
    observer.observe(this._element);
    this._register({ dispose: () => observer.disconnect() });

    // Load assets
    PIXI.Assets.addBundle("fonts", {
      katexRegular: { src: katexRegular.src, data: { family: katexRegular.family } },
      katexItalic: { src: katexItalic.src, data: { family: katexItalic.family } }
    });
    await PIXI.Assets.loadBundle("fonts");
    if(this._isDisposed) return;

    app.stage.interactive = true;
    app.stage.on("click", onClick);
    this._onLoad.fire(app);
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
