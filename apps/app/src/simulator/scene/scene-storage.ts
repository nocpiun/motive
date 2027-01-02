import type { Point } from "@motive/physics";
import type { SceneLabels } from "./names";
import type { SceneState } from "./snapshot";

import { validEnvironment } from "./environment";
import { type SavedScene, Scene } from "./scene";

const prefix = "motive:scene:v1:";

function finite(point: Point) {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function positive(value: number) {
  return Number.isFinite(value) && value > 0 && Number.isFinite(1 / value);
}

function validState(state: SceneState) {
  const { time, bounds, objects } = state;
  if(!Number.isFinite(time) || time < 0) return false;
  if(!positive(bounds.width) || !positive(bounds.height)) return false;
  if(!validEnvironment(state.environment) || !Array.isArray(objects)) return false;

  const ids = new Set<string>();
  for(const obj of objects) {
    if(!obj.id || typeof obj.id !== "string" || ids.has(obj.id)) return false;
    ids.add(obj.id);
    if(typeof obj.name !== "string" || typeof obj.symbol !== "string") return false;
    if(!positive(obj.mass)) return false;
    if(!finite(obj.position) || !finite(obj.velocity)) return false;
    if(obj.acceleration !== undefined && !finite(obj.acceleration)) return false;

    const { shape } = obj;
    if(shape.type === "circle") {
      if(!positive(shape.radius)) return false;
    } else if(shape.type === "box") {
      if(!positive(shape.width) || !positive(shape.height)) return false;
    } else {
      return false;
    }

    if(!Array.isArray(obj.forces)) return false;
    for(const force of obj.forces) {
      if(typeof force.name !== "string" || !finite(force.value)) return false;
    }
  }
  return true;
}

function validScene(saved: SavedScene) {
  const {
    id,
    name,
    template,
    state,
    records
  } = saved;
  if(!Number.isSafeInteger(id) || id < 1) return false;
  if(typeof name !== "string" || typeof template !== "boolean") return false;
  if(!validState(state) || !Array.isArray(records)) return false;

  if(template && (records.length || state.time !== 0)) return false;
  const ids = new Set<number>();
  for(const entry of records) {
    const { snapshot } = entry;
    if(!Number.isSafeInteger(snapshot.id) || snapshot.id < 1) return false;
    if(ids.has(snapshot.id) || typeof snapshot.name !== "string") return false;
    if(!validState(entry.state) || snapshot.time !== entry.state.time) return false;
    ids.add(snapshot.id);
  }
  return true;
}

/** Each save replaces only that document. Saving a template cannot persist other drafts. */
export class SceneStorage {
  public constructor(private readonly _storage: Storage) { }

  public load(labels: SceneLabels) {
    const scenes: Scene[] = [];
    for(let i = 0; i < this._storage.length; i++) {
      const key = this._storage.key(i);
      if(!key?.startsWith(prefix)) continue;

      try {
        const saved: SavedScene = JSON.parse(this._storage.getItem(key));
        if(key !== prefix + saved.id || !validScene(saved)) continue;
        scenes.push(Scene.from(saved, labels));
      } catch {
        // One damaged document must not prevent opening the rest.
      }
    }
    return scenes.sort((a, b) => a.id - b.id);
  }

  public save(scene: Scene) {
    const data = scene.serialize();
    // JSON would turn a non-finite component into null and destroy a usable save.
    if(!validScene(data)) throw new RangeError("Invalid scene state.");
    this._storage.setItem(prefix + scene.id, JSON.stringify(data));
  }

  public remove(id: number) {
    this._storage.removeItem(prefix + id);
  }
}
