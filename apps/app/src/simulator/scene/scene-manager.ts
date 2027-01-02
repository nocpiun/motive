import type { Point } from "@motive/physics";
import type { SceneObject } from "./scene-object";

import { Disposable, Emitter } from "@motive/core";

import { nextName, type SceneLabels } from "./names";
import { type EditorTool, Scene, type SceneChange } from "./scene";
import { SceneStorage } from "./scene-storage";
import { type SavedObject, saveObject } from "./snapshot";

export type EditorChange = SceneChange | "active" | "catalog";

interface CreateOptions {
  source?: Scene
  template?: boolean
  empty?: boolean
}

const defaultBounds = { width: 16, height: 10 };

export class SceneManager extends Disposable {
  private readonly _onDidChange = this._register(new Emitter<EditorChange>());
  private readonly _onDidFocus = this._register(new Emitter<SceneObject>());
  private readonly _onStorageError = this._register(new Emitter<void>());

  private readonly _items = new Map<number, Scene>();
  private readonly _saved = new Map<number, string>();
  private readonly _dirty = new Set<number>();
  private readonly _storage?: SceneStorage;
  private _nextId = 1;
  private _active: Scene | null = null;
  private _clipboard?: SavedObject;

  public readonly builtIn: Scene;

  public constructor(private readonly _labels: SceneLabels, storage?: Storage) {
    super();

    this.builtIn = this._add(new Scene(0, _labels, {
      name: _labels.builtIn,
      template: true,
      bounds: defaultBounds
    }));
    if(!storage) return;

    this._storage = new SceneStorage(storage);
    for(const scene of this._storage.load(_labels)) {
      this._add(scene);
      this._saved.set(scene.id, scene.name);
      this._nextId = Math.max(this._nextId, scene.id + 1);
    }
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }

  public get onStorageError() {
    return this._onStorageError.event;
  }

  public get onDidFocus() {
    return this._onDidFocus.event;
  }

  public focus(obj: SceneObject) {
    if(this.active?.objects.get(obj.id) === obj) this._onDidFocus.fire(obj);
  }

  public get active() {
    return this._active;
  }

  public get tool() {
    return this.active?.tool;
  }

  public set tool(value: EditorTool) {
    if(this.active) this.active.tool = value;
  }

  public get canPaste() {
    return !!this._clipboard && !!this.active && !this.active.readOnly;
  }

  /** Keep copies local to Motive and independent of later simulation steps. */
  public copy() {
    const obj = this.active?.selected;
    if(!obj) return;
    this._clipboard = saveObject(obj);
  }

  public paste(point?: Point) {
    if(!this.canPaste) return;
    const copy = this.active.paste(this._clipboard, point);
    if(copy) this.tool = "select";
    return copy;
  }

  public get scenes() {
    return [...this._items.values()].filter((scene) => !scene.template);
  }

  public get templates() {
    return [...this._items.values()].filter((scene) => scene.template);
  }

  public get(id: number) {
    return this._items.get(id);
  }

  public activate(id: number | null) {
    const next = id === null ? null : this._items.get(id) ?? null;
    if(next === this._active) return;
    this._active = next;
    this._onDidChange.fire("active");
  }

  public create(options: CreateOptions = {}) {
    const { source = this.builtIn, template, empty } = options;
    const siblings = template ? this.templates : this.scenes;
    const label = template ? this._labels.template : this._labels.scene;
    const count = template ? siblings.length - 1 : siblings.length;
    const names = this._reservedNames(siblings);
    const scene = new Scene(this._nextId++, this._labels, {
      name: nextName(label, names, count + 1),
      bounds: source.bounds,
      environment: source.environment,
      template
    });
    if(!empty && source.objects.size) {
      scene.restore({ ...source.capture(), time: 0 });
      scene.paused = true;
    }
    this._add(scene);
    if(template) this.save(scene);
    this._onDidChange.fire("catalog");
    return scene;
  }

  private _add(scene: Scene) {
    this._items.set(scene.id, scene);
    // The scene owns this emitter until the document is removed.
    scene.onDidChange((change) => {
      if(
        change === "environment"
        || change === "objects"
        || change === "snapshots"
        || change === "restore"
      ) {
        this._edited(scene);
      }
      if(this._active === scene) this._onDidChange.fire(change);
    });
    return scene;
  }

  private _reservedNames(siblings: Scene[]) {
    const names = new Set<string>();
    for(const scene of siblings) {
      names.add(scene.name);
      // An unsaved rename must not release the name that will return on reload.
      const saved = this._saved.get(scene.id);
      if(saved) names.add(saved);
    }
    return names;
  }

  public nameTaken(scene: Scene, name: string) {
    const siblings = scene.template ? this.templates : this.scenes;
    const others = siblings.filter((item) => item !== scene);
    return this._reservedNames(others).has(name.trim());
  }

  public rename(scene: Scene, name: string) {
    if(scene.readOnly || !name.trim() || scene.name === name.trim()) return;
    if(this.nameTaken(scene, name)) return;
    scene.name = name.trim();
    this._edited(scene, true);
  }

  private _edited(scene: Scene, renamed = false) {
    if(scene.template) {
      this.save(scene);
      if(renamed) this._onDidChange.fire("catalog");
    } else {
      this._markDirty(scene, renamed);
    }
  }

  private _markDirty(scene: Scene, renamed = false) {
    if(!renamed && this._dirty.has(scene.id)) return;
    this._dirty.add(scene.id);
    this._onDidChange.fire("catalog");
  }

  public get hasUnsavedChanges() {
    return this._dirty.size > 0;
  }

  public isDirty(scene: Scene) {
    return this._dirty.has(scene.id);
  }

  public isSaved(scene: Scene) {
    return this._saved.has(scene.id);
  }

  public save(scene: Scene) {
    if(!this._storage || scene.readOnly || !this._items.has(scene.id)) return false;
    try {
      this._storage.save(scene);
    } catch {
      if(scene.template) this._markDirty(scene);
      this._onStorageError.fire();
      return false;
    }
    const wasDirty = this._dirty.delete(scene.id);
    this._saved.set(scene.id, scene.name);
    if(wasDirty || !scene.template) this._onDidChange.fire("catalog");
    return true;
  }

  public remove(scene: Scene) {
    if(scene.readOnly || !this._items.has(scene.id)) return;
    try {
      this._storage?.remove(scene.id);
    } catch {
      this._onStorageError.fire();
      return;
    }

    if(this._active === scene) this.activate(null);
    this._items.delete(scene.id);
    this._saved.delete(scene.id);
    this._dirty.delete(scene.id);
    scene.dispose();
    this._onDidChange.fire("catalog");
  }

  public override dispose() {
    if(this._isDisposed) return;
    for(const scene of this._items.values()) {
      scene.dispose();
    }
    this._items.clear();
    super.dispose();
  }
}
