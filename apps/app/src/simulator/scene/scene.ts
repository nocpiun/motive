import { Disposable, Emitter } from "@motive/core";
import {
  type Body,
  type Bounds,
  type Point,
  type Shape,
  Vector,
  World
} from "@motive/physics";

import { Simulation } from "../simulation";
import {
  applyEnvironment,
  defaultEnvironment,
  type Environment,
  readEnvironment,
  validEnvironment
} from "./environment";
import { constrain, fits, pastePosition } from "./geometry";
import { nextName, type SceneLabels } from "./names";
import { defaultShape, type ObjectType, SceneObject } from "./scene-object";
import {
  captureScene,
  restoreBody,
  type SavedObject,
  type SceneState,
  type Snapshot
} from "./snapshot";

export type EditorTool = ObjectType | "select";

export type SceneChange = (
  "environment"
  | "objects"
  | "selection"
  | "snapshots"
  | "restore"
  | "overflow"
  | "tool"
  | "view"
  | "step"
  | "pause"
);

export interface ViewOptions {
  grid: boolean
  rulers: boolean
  snap: boolean
}

export interface RecordEntry {
  snapshot: Snapshot
  state: SceneState
}

interface SceneOptions {
  name: string
  bounds: Bounds
  environment?: Environment
  template?: boolean
}

export interface SavedScene {
  id: number
  name: string
  template: boolean
  state: SceneState
  records: readonly RecordEntry[]
}

export class Scene extends Disposable {
  private readonly _onDidChange = this._register(new Emitter<SceneChange>());
  private readonly _objects = new Map<string, SceneObject>();
  private readonly _records: RecordEntry[] = [];
  private _nextSnapshot = 1;
  private _selected: SceneObject | null = null;
  private _bounds: Bounds;
  private _tool: EditorTool = "ball";
  private _placementTool: ObjectType = "ball";
  private _view: ViewOptions = { grid: true, rulers: true, snap: false };

  public readonly simulation: Simulation;
  public readonly template: boolean;
  public name: string;

  public constructor(
    public readonly id: number,
    private readonly _labels: SceneLabels,
    options: SceneOptions
  ) {
    super();

    const { name, bounds, template = false, environment = defaultEnvironment } = options;
    this.name = name;
    this.template = template;
    this.simulation = new Simulation(new World({ ground: true }), template);
    this._bounds = { ...bounds };
    applyEnvironment(this.world, this._bounds, environment);
  }

  public get readOnly() {
    return this.template && this.id === 0;
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }

  public get world() {
    return this.simulation.world;
  }

  public get bounds(): Readonly<Bounds> {
    return this._bounds;
  }

  public resize(bounds: Bounds) {
    if(this.readOnly) return;
    const { width, height } = bounds;
    const valid = (n: number) => n > 0 && Number.isFinite(n) && Number.isFinite(1 / n);
    if(!valid(width) || !valid(height)) {
      throw new RangeError("Invalid scene dimensions.");
    }
    if(width === this._bounds.width && height === this._bounds.height) return;

    if(this.world.bounds && !this._fitAll(bounds)) return;
    this._bounds = { width, height };
    if(this.world.bounds) this.world.bounds = this._bounds;
    this._onDidChange.fire("environment");
  }

  public get environment() {
    return readEnvironment(this.world);
  }

  public setEnvironment(patch: Partial<Environment>) {
    if(this.readOnly) return;
    const current = this.environment;
    const values = { ...current, ...patch };
    if(!validEnvironment(values)) throw new RangeError("Invalid scene environment.");
    if(Object.keys(current).every((key) => current[key] === values[key])) return;
    if(values.wallMode && !this.world.bounds && !this._fitAll(this._bounds)) return;
    applyEnvironment(this.world, this._bounds, values);
    this._onDidChange.fire("environment");
  }

  private _fitAll(bounds: Bounds) {
    // Validate the entire edit before moving any bodies.
    for(const { shape } of this.world.bodies) {
      if(!this._fits(shape, bounds)) return false;
    }
    for(const body of this.world.bodies) {
      body.position = constrain(body.position, body.shape, bounds);
    }
    return true;
  }

  private _fits(shape: Shape, bounds = this.world.bounds) {
    if(fits(shape, bounds)) return true;
    this._onDidChange.fire("overflow");
    return false;
  }

  public get tool() {
    return this._tool;
  }

  public set tool(value: EditorTool) {
    if(this._tool === value) return;
    this._tool = value;
    if(value !== "select") {
      this._placementTool = value;
      this.select(null);
    }
    this._onDidChange.fire("tool");
  }

  public get placementTool() {
    return this._placementTool;
  }

  public get view(): Readonly<ViewOptions> {
    return this._view;
  }

  public toggleView(option: keyof ViewOptions) {
    this._view = { ...this._view, [option]: !this._view[option] };
    if(option === "snap" && this._view.snap) this._view.grid = true;
    if(!this._view.grid) this._view.snap = false;
    this._onDidChange.fire("view");
  }

  public get paused() {
    return this.simulation.paused;
  }

  public set paused(value: boolean) {
    if(this.template || this.paused === value) return;
    this.simulation.paused = value;
    this._onDidChange.fire("pause");
  }

  public step() {
    if(this.template || !this.paused) return;
    this.simulation.step();
    this._onDidChange.fire("step");
  }

  public get objects(): ReadonlyMap<string, SceneObject> {
    return this._objects;
  }

  public get selected() {
    return this._selected;
  }

  public select(obj: SceneObject | null) {
    // Picking the current object again reveals its inspector after a sidebar switch.
    if(!obj && !this._selected) return;
    if(obj && this._objects.get(obj.id) !== obj) return;

    this._selected = obj;
    this._onDidChange.fire("selection");
  }

  public add(
    type: ObjectType,
    position: Vector,
    mass = 1,
    velocity = Vector.Zero
  ) {
    if(this.readOnly) return;
    const shape = defaultShape(type);
    if(!this._fits(shape)) return;

    const body = this.world.addBody({
      position: constrain(position, shape, this.world.bounds),
      mass,
      velocity,
      shape
    });
    const name = nextName(this._labels[type], this._objectNames(type));
    const obj = this._attach(body, undefined, name);
    this._onDidChange.fire("objects");
    return obj;
  }

  private _objectNames(type: ObjectType, exclude?: SceneObject) {
    const names = new Set<string>();
    for(const obj of this.objects.values()) {
      if(obj.type === type && obj !== exclude) names.add(obj.name);
    }
    return names;
  }

  public objectNameTaken(obj: SceneObject, name: string) {
    return this._objectNames(obj.type, obj).has(name.trim());
  }

  public paste(data: SavedObject, point?: Point) {
    if(this.readOnly || !this._fits(data.shape)) return;

    const position = (
      point
      ? constrain(point, data.shape, this.world.bounds)
      : pastePosition(this.world, data.shape, data.position)
    );
    const body = restoreBody(this.world, { ...data, position, acceleration: undefined });
    const type = data.shape.type === "circle" ? "ball" : "block";
    const name = nextName(data.name.replace(/ \d+$/, ""), this._objectNames(type));
    const obj = this._attach(body, undefined, name, data.symbol);
    this.select(obj);
    this._onDidChange.fire("objects");
    return obj;
  }

  private _attach(body: Body, id?: string, name?: string, symbol?: string) {
    const obj = new SceneObject(
      this,
      body,
      id,
      name,
      symbol
    );
    this._objects.set(obj.id, obj);

    // Removing the object also disposes its emitter.
    obj.onDidChange(() => this._onDidChange.fire("objects"));
    return obj;
  }

  public resizeSelected(shape: Shape) {
    if(!this.paused || !this.selected) return;
    const { body } = this.selected;
    if(shape.type !== body.shape.type || !this._fits(shape)) return;

    body.resize(shape);
    body.position = constrain(body.position, shape, this.world.bounds);
    this._onDidChange.fire("objects");
  }

  public setMotion(key: "position" | "velocity", x: number, y: number) {
    if(!this.paused || !this.selected) return;
    if(!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError("Expected finite components.");
    }

    const { body } = this.selected;
    const point = new Vector(x, y);
    if(key === "position") {
      body.position = constrain(point, body.shape, this.world.bounds);
    } else {
      body.velocity = point;
    }
    this._onDidChange.fire("objects");
  }

  public hitTest(point: Point) {
    let hit: SceneObject | undefined;
    for(const obj of this.objects.values()) {
      const { position, halfWidth, halfHeight, shape } = obj.body;
      const x = Math.abs(point.x - position.x);
      const y = Math.abs(point.y - position.y);
      if(x > halfWidth || y > halfHeight) continue;
      if(shape.type === "circle" && Math.hypot(x, y) > shape.radius) continue;
      hit = obj;
    }
    return hit;
  }

  public remove(obj: SceneObject) {
    if(this.readOnly || this._objects.get(obj.id) !== obj) return;
    if(this._selected === obj) this._selected = null;

    this._objects.delete(obj.id);
    this.world.removeBody(obj.body);
    obj.dispose();
    this._onDidChange.fire("objects");
  }

  private _clear(time = 0) {
    this._selected = null;
    for(const obj of this._objects.values()) {
      obj.dispose();
    }
    this._objects.clear();
    this.simulation.clear(this.template ? 0 : time);
  }

  public clear() {
    if(this.readOnly) return;
    this._clear();
    this._onDidChange.fire("restore");
  }

  public capture(): SceneState {
    return captureScene(this.world, this._bounds, this._objects.values());
  }

  public restore(state: SceneState) {
    if(this.readOnly) return;
    this._clear(state.time);
    this._bounds = { ...state.bounds };
    applyEnvironment(this.world, this._bounds, state.environment);
    for(const data of state.objects) {
      const body = restoreBody(this.world, data);
      this._attach(body, data.id, data.name, data.symbol);
    }
    this._onDidChange.fire("restore");
  }

  public serialize(): SavedScene {
    return {
      id: this.id,
      name: this.name,
      template: this.template,
      state: this.capture(),
      records: this._records
    };
  }

  public static from(saved: SavedScene, labels: SceneLabels) {
    const {
      id,
      name,
      template,
      state,
      records
    } = saved;
    const scene = new Scene(id, labels, { name, template, bounds: state.bounds });
    scene.restore(state);
    scene.paused = true;
    for(const entry of records) {
      scene._records.push(entry);
      scene._nextSnapshot = Math.max(scene._nextSnapshot, entry.snapshot.id + 1);
    }
    return scene;
  }

  public get snapshots(): readonly Snapshot[] {
    return this._records.map((entry) => entry.snapshot);
  }

  public createSnapshot(name = "") {
    if(this.template) return;
    const names = new Set(this.snapshots.map((snapshot) => snapshot.name));
    if(names.has(name.trim())) return;

    const state = this.capture();
    const id = this._nextSnapshot++;
    const title = name.trim() || nextName(this._labels.snapshot, names, id);
    const snapshot = { id, name: title, time: state.time };
    this._records.push({ snapshot, state });
    this._onDidChange.fire("snapshots");
    return snapshot;
  }

  public restoreSnapshot(id: number) {
    const record = this._records.find((entry) => entry.snapshot.id === id);
    if(!record) return;
    this.paused = true;
    this.restore(record.state);
  }

  public snapshotNameTaken(id: number, name: string) {
    return this.snapshots.some((item) => item.id !== id && item.name === name.trim());
  }

  public renameSnapshot(id: number, name: string) {
    const entry = this._records.find((item) => item.snapshot.id === id);
    if(!entry || !name.trim() || this.snapshotNameTaken(id, name)) return;
    if(entry.snapshot.name === name.trim()) return;
    entry.snapshot = { ...entry.snapshot, name: name.trim() };
    this._onDidChange.fire("snapshots");
  }

  public deleteSnapshot(id: number) {
    const index = this._records.findIndex((entry) => entry.snapshot.id === id);
    if(index < 0) return;
    this._records.splice(index, 1);
    this._onDidChange.fire("snapshots");
  }

  public reset() {
    if(this.template) return;
    const latest = this._records.at(-1);
    if(latest) {
      this.paused = true;
      this.restore(latest.state);
    } else {
      this.clear();
    }
  }

  public override dispose() {
    if(this._isDisposed) return;
    this._clear();
    this._records.length = 0;
    super.dispose();
  }
}
