import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi
} from "vitest";

import { Force, Vector } from "@motive/physics";

import { SceneManager } from "./scene-manager";

const labels = {
  scene: "Scene",
  template: "Template",
  builtIn: "Default",
  snapshot: "Snapshot",
  ball: "Ball",
  block: "Block"
};

let manager: SceneManager;
const position = new Vector(1, 5);

beforeEach(() => {
  manager = new SceneManager(labels, localStorage);
});

afterEach(() => {
  manager.dispose();
  vi.restoreAllMocks();
  localStorage.clear();
});

function reload() {
  manager.dispose();
  manager = new SceneManager(labels, localStorage);
}

it("keeps gravity, walls, world dimensions and pause state local to a scene", () => {
  const earth = manager.create();
  const moon = manager.create();
  manager.activate(moon.id);
  moon.setEnvironment({ gravity: 1.62, wallMode: false });
  moon.resize({ width: 32, height: 18 });
  moon.paused = true;
  expect(moon.world.bounds).toBeNull();
  expect(moon.world.ground).toBe(true);

  manager.activate(earth.id);
  expect(earth.world.bounds).toEqual({ width: 16, height: 10 });
  expect(earth.world.gravity).toBe(9.8);
  expect(earth.paused).toBe(false);

  manager.activate(moon.id);
  moon.setEnvironment({ wallMode: true });
  expect(moon.world.bounds).toEqual({ width: 32, height: 18 });
  expect(moon.world.gravity).toBe(1.62);
  expect(moon.paused).toBe(true);
  expect(() => moon.resize({ width: -1, height: 2 })).toThrow(RangeError);
  expect(() => moon.setEnvironment({ damping: 2 })).toThrow(RangeError);
  expect(moon.environment.damping).toBe(.9);
});

it("protects the default template and freezes custom templates", () => {
  const { builtIn } = manager;
  builtIn.add("ball", position);
  builtIn.setEnvironment({ gravity: 0 });
  manager.remove(builtIn);
  expect(manager.templates).toEqual([builtIn]);
  expect(builtIn.objects.size).toBe(0);
  expect(builtIn.environment.gravity).toBe(9.8);

  const scene = manager.create();
  const ball = scene.add("ball", position);
  scene.simulation.advance(.1);
  scene.createSnapshot();
  scene.select(ball);
  const template = manager.create({ source: scene, template: true });
  template.paused = false;
  template.simulation.advance(.5);
  template.simulation.step();
  template.createSnapshot();
  expect(template.paused).toBe(true);
  expect(template.world.time).toBe(0);
  expect(template.selected).toBeNull();
  expect(template.snapshots).toHaveLength(0);
  const initial = scene.capture().objects.map((obj) => ({
    ...obj,
    acceleration: { x: 0, y: 0 }
  }));
  expect(template.capture().objects).toEqual(initial);

  const copy = manager.create({ source: template });
  expect(copy.paused).toBe(true);
  copy.paused = false;
  copy.simulation.advance(.1);
  expect(copy.objects.get(ball.id).body.position.y).toBeLessThan(ball.body.position.y);
  expect(template.capture().objects).toEqual(initial);
});

it("auto-saves templates without saving scenes or subsequent draft edits", () => {
  const draft = manager.create();
  draft.setEnvironment({ gravity: 1.62 });
  draft.add("block", position);
  const template = manager.create({ source: draft, template: true, empty: true });
  expect(template.objects.size).toBe(0);
  expect(template.environment.gravity).toBe(1.62);

  const saved = manager.create();
  saved.add("ball", position);
  manager.save(saved);
  saved.clear();

  manager.rename(template, "Moon");
  const obj = template.add("block", position);
  obj.applySettings({ name: "A", symbol: "a", mass: 4 });
  reload();

  expect(manager.scenes).toHaveLength(1);
  expect(manager.get(saved.id).objects.size).toBe(1);
  expect(manager.get(saved.id).paused).toBe(true);
  const restored = manager.get(template.id);
  expect(restored.name).toBe("Moon");
  expect(restored.objects.get(obj.id).getSettings()).toEqual({ name: "A", symbol: "a", mass: 4 });

  manager.remove(restored);
  reload();
  expect(manager.templates).toEqual([manager.builtIn]);
});

it("restores time, environment, object identity and custom forces from saved snapshots", () => {
  const scene = manager.create();
  const ball = scene.add("ball", position);
  ball.body.forces.set("push", new Force(1, 0));
  const first = scene.createSnapshot("Start");
  scene.simulation.advance(.2);
  scene.setEnvironment({ gravity: 0 });
  scene.resize({ width: 10, height: 10 });

  const second = scene.createSnapshot();
  const expected = scene.capture();
  scene.simulation.advance(.1);
  scene.add("block", position);
  const current = scene.capture();
  expect(manager.save(scene)).toBe(true);
  reload();

  const restored = manager.get(scene.id);
  expect(restored.capture()).toEqual(current);
  expect(restored.snapshots).toEqual([first, second]);
  restored.restoreSnapshot(first.id);
  expect(restored.world.time).toBe(0);
  expect(restored.objects.get(ball.id).body.position).toEqual(position);
  restored.reset();
  expect(restored.capture()).toEqual(expected);
  restored.objects.get(ball.id).body.mass = 7;
  restored.reset();
  expect(restored.capture()).toEqual(expected);
  expect(restored.createSnapshot().id).toBeGreaterThan(second.id);
});

it("resets to an empty world without losing environment settings", () => {
  const scene = manager.create();
  scene.setEnvironment({ gravity: 1.62 });
  scene.select(scene.add("ball", position));
  scene.simulation.advance(.1);
  scene.reset();
  expect(scene.selected).toBeNull();
  expect(scene.objects.size).toBe(0);
  expect(scene.world.time).toBe(0);
  expect(scene.environment.gravity).toBe(1.62);
});

it("skips broken documents and reports failed saves without discarding a draft", () => {
  const scene = manager.create();
  manager.save(scene);
  localStorage.setItem("motive:scene:v1:2", "{");
  reload();
  expect(manager.scenes).toHaveLength(1);

  const draft = manager.create();
  const onError = vi.fn();
  manager.onStorageError(onError);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Full");
  });
  expect(manager.save(draft)).toBe(false);
  expect(manager.isSaved(draft)).toBe(false);
  expect(onError).toHaveBeenCalledOnce();
  expect(manager.get(draft.id)).toBe(draft);
});

it("marks manual edits, never the passage of time or changes in selection", () => {
  const scene = manager.create();
  manager.activate(scene.id);
  const ball = scene.add("ball", position);
  expect(manager.isDirty(scene)).toBe(true);
  expect(manager.save(scene)).toBe(true);

  scene.simulation.advance(.2);
  scene.paused = true;
  scene.toggleView("rulers");
  scene.toggleView("snap");
  scene.select(ball);
  expect(manager.isDirty(scene)).toBe(false);

  scene.setMotion("velocity", 1, 2);
  expect(manager.isDirty(scene)).toBe(true);
  manager.save(scene);
  scene.createSnapshot();
  expect(manager.isDirty(scene)).toBe(true);
  reload();
  expect(manager.get(scene.id).snapshots).toHaveLength(0);
  expect(manager.isDirty(manager.get(scene.id))).toBe(false);
});

it("does not mutate copies when the source changes, including across templates", () => {
  const source = manager.create();
  const obj = source.add("block", position);
  obj.applySettings({ name: "A", symbol: "m1", mass: 2 });
  source.select(obj);
  manager.activate(source.id);
  manager.copy();
  source.remove(obj);
  manager.activate(manager.builtIn.id);
  expect(manager.canPaste).toBe(false);

  const template = manager.create({ template: true });
  manager.activate(template.id);
  const pasted = manager.paste();
  expect(pasted.id).not.toBe(obj.id);
  expect(pasted.body.position).toEqual(new Vector(1.5, 5));
  expect(pasted.body.mass).toBe(2);
  expect(pasted.symbol).toBe("m1");
  expect(template.selected).toBe(pasted);
  expect(manager.tool).toBe("select");

  reload();
  expect(manager.get(template.id).objects.size).toBe(1);
  expect(manager.scenes).toHaveLength(0);
});

it("validates every body before shrinking the scene or restoring walls", () => {
  const scene = manager.create();
  scene.paused = true;
  const a = scene.add("ball", new Vector(15, 7));
  const b = scene.add("block", new Vector(9, 4));
  scene.select(b);
  scene.resizeSelected({ type: "box", width: 6, height: 2 });
  const changes = vi.fn();
  scene.onDidChange(changes);

  scene.resize({ width: 5, height: 5 });
  expect(changes).toHaveBeenCalledWith("overflow");
  expect(scene.bounds).toEqual({ width: 16, height: 10 });
  expect(a.body.position).toEqual(new Vector(15, 7));

  scene.resize({ width: 6, height: 5 });
  expect(a.body.position).toEqual(new Vector(5.75, 4.75));
  expect(b.body.position).toEqual(new Vector(3, 4));
  scene.resizeSelected({ type: "box", width: 7, height: 2 });
  expect(b.body.halfWidth).toBe(3);

  scene.setEnvironment({ wallMode: false });
  scene.setMotion("position", -1, -4);
  expect(b.body.position).toEqual(new Vector(-1, 1));
  scene.resize({ width: 2, height: 1 });
  scene.setEnvironment({ wallMode: true });
  expect(scene.world.bounds).toBeNull();
  expect(b.body.position).toEqual(new Vector(-1, 1));
});

it("pauses on restore, resets to the newest snapshot and never consumes it", () => {
  const scene = manager.create();
  const ball = scene.add("ball", position);
  const first = scene.createSnapshot();
  scene.remove(ball);
  scene.setEnvironment({ gravity: 1.62 });
  const second = scene.createSnapshot();
  scene.renameSnapshot(first.id, "Earth");
  scene.restoreSnapshot(first.id);
  expect(scene.paused).toBe(true);
  expect(scene.objects.size).toBe(1);
  expect(scene.snapshots[0].name).toBe("Earth");

  scene.paused = false;
  scene.reset();
  expect(scene.paused).toBe(true);
  expect(scene.objects.size).toBe(0);
  expect(scene.environment.gravity).toBe(1.62);
  expect(scene.snapshots).toHaveLength(2);

  scene.deleteSnapshot(second.id);
  scene.reset();
  expect(scene.objects.get(ball.id).body.position).toEqual(position);
  scene.deleteSnapshot(first.id);
  scene.paused = false;
  scene.reset();
  expect(scene.objects.size).toBe(0);
  expect(scene.paused).toBe(false);
});

it("keeps shape, symbol, name and velocity after copying from a frozen template", () => {
  const template = manager.create({ template: true });
  const ball = template.add("ball", position);
  template.select(ball);
  template.resizeSelected({ type: "circle", radius: .8 });
  template.setMotion("velocity", 2.5, -.75);
  ball.applySettings({ name: "Moon", symbol: "M", mass: 2 });

  const scene = manager.create({ source: template });
  const copy = scene.objects.get(ball.id);
  expect(copy.getSettings()).toEqual(ball.getSettings());
  expect(copy.body).not.toBe(ball.body);
  expect(copy.body.halfHeight).toBe(.8);
  expect(copy.body.velocity).toEqual(new Vector(2.5, -.75));
  expect(scene.paused).toBe(true);
  expect(scene.selected).toBeNull();
  expect(scene.world.time).toBe(0);
  scene.step();
  expect(copy.body.position.x).toBeGreaterThan(1);
  expect(ball.body.position).toEqual(position);
});

it("keeps selection, the last placement tool and guides local to the open document", () => {
  const first = manager.create();
  manager.activate(first.id);
  manager.tool = "block";
  manager.tool = "select";
  const obj = first.add("block", position);
  first.select(obj);
  first.toggleView("snap");
  first.toggleView("rulers");

  const second = manager.create();
  manager.activate(second.id);
  expect(manager.tool).toBe("ball");
  expect(second.selected).toBeNull();
  expect(second.view).toEqual({ grid: true, rulers: true, snap: false });

  manager.activate(first.id);
  expect(manager.tool).toBe("select");
  expect(first.placementTool).toBe("block");
  expect(first.view).toEqual({ grid: true, rulers: false, snap: true });
  expect(first.selected).toBe(obj);
  manager.save(first);
  reload();

  const restored = manager.get(first.id);
  expect(restored.selected).toBeNull();
  expect(restored.tool).toBe("ball");
  expect(restored.view).toEqual(second.view);
});

it("numbers each kind separately and rejects duplicate names within a kind", () => {
  const first = manager.create();
  const template = manager.create({ template: true });
  const second = manager.create();
  expect([first.name, template.name, second.name]).toEqual([
    "Scene 1",
    "Template 1",
    "Scene 2"
  ]);

  manager.rename(first, " Scene 2 ");
  expect(first.name).toBe("Scene 1");
  manager.rename(first, "Scene 3");
  expect(manager.create().name).toBe("Scene 4");
  manager.rename(template, "Default");
  expect(template.name).toBe("Template 1");
  manager.rename(template, "Scene 3");
  expect(template.name).toBe("Scene 3");

  const ball = first.add("ball", position);
  const block = first.add("block", new Vector(3, 5));
  const other = first.add("ball", new Vector(4, 5));
  expect([ball.name, block.name, other.name]).toEqual(["Ball 1", "Block 1", "Ball 2"]);
  expect(first.objectNameTaken(ball, other.name)).toBe(true);
  expect(first.objectNameTaken(ball, block.name)).toBe(false);

  const a = first.createSnapshot();
  const b = first.createSnapshot();
  first.renameSnapshot(b.id, a.name);
  expect(first.snapshots[1].name).toBe("Snapshot 2");
});

it("looks for space beside a copy while pointer paste permits overlap", () => {
  const scene = manager.create();
  manager.activate(scene.id);
  scene.paused = true;
  const obj = scene.add("ball", new Vector(14.75, 5));
  scene.select(obj);
  manager.copy();
  const first = manager.paste();
  expect(first.body.position).toEqual(new Vector(15.25, 5));
  expect(manager.paste().body.position).toEqual(new Vector(15.75, 5));
  expect(manager.paste().body.position).toEqual(new Vector(14.25, 5));
  const overlapping = manager.paste(obj.body.position);
  expect(overlapping.body.position).toEqual(obj.body.position);
  expect(scene.selected).toBe(overlapping);
  expect(scene.objects.size).toBe(5);
});

it("reserves the last saved name until a pending rename is saved", () => {
  const first = manager.create();
  const second = manager.create();
  manager.rename(first, "A");
  manager.save(first);
  manager.rename(first, "B");
  expect(manager.nameTaken(second, "A")).toBe(true);
  expect(manager.nameTaken(second, "B")).toBe(true);
  expect(manager.nameTaken(first, "A")).toBe(false);

  manager.save(first);
  expect(manager.nameTaken(second, "A")).toBe(false);
  manager.rename(second, "A");
  manager.save(second);
  reload();
  expect(manager.scenes.map((scene) => scene.name)).toEqual(["B", "A"]);
});

it("keeps the last valid local copy when the current state cannot be serialized", () => {
  const scene = manager.create();
  const obj = scene.add("ball", position);
  expect(manager.save(scene)).toBe(true);
  const saved = scene.capture();
  const error = vi.fn();
  manager.onStorageError(error);

  obj.body.velocity = new Vector(Number.POSITIVE_INFINITY, 0);
  expect(manager.save(scene)).toBe(false);
  expect(error).toHaveBeenCalledOnce();
  reload();
  expect(manager.get(scene.id).capture()).toEqual(saved);
});

it("recovers a failed template autosave on the next edit", () => {
  const template = manager.create({ template: true });
  const error = vi.fn();
  manager.onStorageError(error);
  vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new Error("Full");
  });
  template.setEnvironment({ gravity: 1.62 });
  expect(manager.isDirty(template)).toBe(true);
  expect(error).toHaveBeenCalledOnce();
  template.add("ball", position);
  expect(manager.isDirty(template)).toBe(false);
  reload();

  const saved = manager.get(template.id);
  expect(saved.environment.gravity).toBe(1.62);
  expect(saved.objects.size).toBe(1);
});

it("rejects invalid changes before moving objects behind newly enabled walls", () => {
  const scene = manager.create();
  scene.setEnvironment({ wallMode: false });
  const obj = scene.add("ball", new Vector(-3, 14));
  expect(() => scene.setEnvironment({ wallMode: true, damping: 3 })).toThrow(RangeError);
  expect(scene.world.bounds).toBeNull();
  expect(obj.body.position).toEqual(new Vector(-3, 14));
});

it("restores the measured impact acceleration but starts new experiments at zero", () => {
  const scene = manager.create();
  manager.activate(scene.id);
  const start = new Vector(4, .26);
  const obj = scene.add("ball", start, 1, new Vector(0, -8));
  scene.paused = true;
  scene.step();
  const impact = obj.body.acceleration;
  expect(impact.y).toBeGreaterThan(0);
  const snapshot = scene.createSnapshot();
  scene.step();
  const freeFall = obj.body.acceleration;
  expect(freeFall.y).toBeCloseTo(-9.8);
  expect(manager.save(scene)).toBe(true);
  reload();

  const saved = manager.get(scene.id);
  manager.activate(saved.id);
  expect(saved.objects.get(obj.id).body.acceleration).toEqual(freeFall);
  saved.restoreSnapshot(snapshot.id);
  expect(saved.objects.get(obj.id).body.acceleration).toEqual(impact);

  saved.select(saved.objects.get(obj.id));
  manager.copy();
  expect(manager.paste().body.acceleration).toEqual(Vector.Zero);
  const template = manager.create({ source: saved, template: true });
  expect(template.objects.get(obj.id).body.acceleration).toEqual(Vector.Zero);
  const copy = manager.create({ source: template });
  expect(copy.objects.get(obj.id).body.acceleration).toEqual(Vector.Zero);
  copy.step();
  expect(copy.objects.get(obj.id).body.acceleration.y).toBeCloseTo(-9.8);
});
