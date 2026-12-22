import type { Bounds } from "@/physics/collision";

import { type Point, Vector } from "@/physics/vector";

/** Keep the experiment's dimensions fixed when the display changes size. */
export class Viewport {
	public static readonly pixelsPerMeter = 60;
	public static readonly groundMargin = 25;
	public readonly bounds: Bounds;
	public scale: number;
	public left: number;
	public bottom: number;

	public constructor(width: number, height: number) {
		this.bounds = {
			width: Math.max(30, width) / Viewport.pixelsPerMeter,
			height: Math.max(30, height - Viewport.groundMargin) / Viewport.pixelsPerMeter
		};
		this.resize(width, height);
	}

	public resize(width: number, height: number) {
		this.bottom = Math.max(1, height - Viewport.groundMargin);
		this.scale = Math.min(Math.max(1, width) / this.bounds.width, this.bottom / this.bounds.height);
		this.left = (width - this.bounds.width * this.scale) / 2;
	}

	public toWorld(point: Point) {
		return new Vector((point.x - this.left) / this.scale, (this.bottom - point.y) / this.scale);
	}

	public toScreen(point: Point): Point {
		return { x: this.left + point.x * this.scale, y: this.bottom - point.y * this.scale };
	}
}
