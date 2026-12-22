import * as PIXI from "pixi.js";
import { ArrowRightFromLine, MoveUpRight, RotateCw } from "lucide";

import { Emitter, type Event } from "@/common/event";
import { Component, type ComponentLike, type IComponent } from "@/ui/ui";
import { contextMenuProvider } from "@/ui/contextMenu/context-menu-provider";
import { $ } from "@/common/i18n";
import KatexRegularTTF from "@/assets/fonts/KaTeX_Main-Regular.ttf";
import KatexRegularWOFF from "@/assets/fonts/KaTeX_Main-Regular.woff";
import KatexRegularWOFF2 from "@/assets/fonts/KaTeX_Main-Regular.woff2";
import KatexItalicTTF from "@/assets/fonts/KaTeX_Main-Italic.ttf";
import KatexItalicWOFF from "@/assets/fonts/KaTeX_Main-Italic.woff";
import KatexItalicWOFF2 from "@/assets/fonts/KaTeX_Main-Italic.woff2";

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

		if(import.meta.env.MODE !== "test") {
			try {
				this._init();
			} catch (e) {
				throw new Error("Unable to load PIXI.js and canvas.");
			}
		}

		// Context Menu

		contextMenuProvider.registerContextMenu(this, [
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
		]);

		this._register(this._onLoad);
		this._register(this._onResize);
	}

	private async _init(): Promise<void> {
		// Init PIXI
		await this._app.init(this._pixiOptions);

		// Init canvas element
		this._element.appendChild(this._app.canvas);
		this._app.canvas.classList.add("motive-canvas");
		this._app.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
		const onResize = () => this._onResize.fire();
		this._app.renderer.on("resize", onResize);
		this._register({ dispose: () => this._app.renderer.off("resize", onResize) });

		// Load assets
		PIXI.Assets.addBundle("fonts", {
			katexRegular: {
				src: [KatexRegularTTF, KatexRegularWOFF, KatexRegularWOFF2],
				data: { family: "KaTeX-Regular" }
			},
			katexItalic: {
				src: [KatexItalicTTF, KatexItalicWOFF, KatexItalicWOFF2],
				data: { family: "KaTeX-Italic" }
			}
		});
		await PIXI.Assets.loadBundle("fonts");

		// Set up interactions
		this._app.stage.interactive = true;
		this._app.stage.on("click", (e) => {
			this._onClick.fire(e);
		});

		// Ready
		this._onLoad.fire(this._app);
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
