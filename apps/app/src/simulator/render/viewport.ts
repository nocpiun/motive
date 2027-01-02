import { type Bounds, type Point, Vector } from "@motive/physics";

/** A scene's camera. All world coordinates are in metres, with +y pointing up. */
export class Viewport {
  public static readonly pixelsPerMeter = 60;
  private static readonly _margin = 25;

  public width: number;
  public height: number;

  private _center: Point;
  private _zoom = 1;
  private _fitScale: number;

  public constructor(width: number, height: number, public bounds: Readonly<Bounds>) {
    this.resize(width, height);
    this.fit();
  }

  public get zoom() {
    return this._zoom;
  }

  public get scale() {
    return this._fitScale * this._zoom;
  }

  public get left() {
    return this.width / 2 - this._center.x * this.scale;
  }

  public get bottom() {
    return this.height / 2 + this._center.y * this.scale;
  }

  public resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    const inset = 2 * Viewport._margin;
    this._fitScale = Math.min(
      Math.max(1, width - inset) / this.bounds.width,
      Math.max(1, height - inset) / this.bounds.height
    );
  }

  public fit(bounds = this.bounds) {
    this.bounds = bounds;
    this.resize(this.width, this.height);
    this._zoom = 1;
    this._center = { x: bounds.width / 2, y: bounds.height / 2 };
  }

  public focus(point: Point) {
    this._center = { x: point.x, y: point.y };
  }

  public pan(dx: number, dy: number) {
    this._center = {
      x: this._center.x - dx / this.scale,
      y: this._center.y + dy / this.scale
    };
  }

  public zoomAt(factor: number, anchor?: Point) {
    if(!Number.isFinite(factor) || factor <= 0) return;
    const cursor = anchor ?? { x: this.width / 2, y: this.height / 2 };
    const point = this.toWorld(cursor);

    this._zoom = Math.max(.1, Math.min(this._zoom * factor, 16));
    const projected = this.toScreen(point);
    this.pan(cursor.x - projected.x, cursor.y - projected.y);
  }

  /** Use 1, 2 or 5 times a power of ten to keep ticks legible at any scale. */
  public get gridStep() {
    const step = 20 / this.scale;
    const power = 10 ** Math.floor(Math.log10(step));
    for(const size of [1, 2, 5]) {
      if(size * power >= step) return size * power;
    }
    return 10 * power;
  }

  public snap(point: Point) {
    const step = this.gridStep;
    const x = Math.round(point.x / step) * step;
    const y = Math.round(point.y / step) * step;
    return new Vector(x, y);
  }

  public toWorld(point: Point) {
    return new Vector(
      (point.x - this.left) / this.scale,
      (this.bottom - point.y) / this.scale
    );
  }

  public toScreen(point: Point): Point {
    return {
      x: this.left + point.x * this.scale,
      y: this.bottom - point.y * this.scale
    };
  }
}
