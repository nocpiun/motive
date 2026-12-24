import { Disposable, type IDisposable } from "./lifecycle";

export type Listener<T> = (data: T) => void;
export type Event<T> = (callback: Listener<T>) => IDisposable;

export class Emitter<T = void> extends Disposable {
  private readonly _listeners = new Set<Listener<T>>();

  public readonly event: Event<T> = (callback) => this._subscribe(callback, false);
  public readonly onceEvent: Event<T> = (callback) => this._subscribe(callback, true);

  private _subscribe(callback: Listener<T>, once: boolean): IDisposable {
    if(this._isDisposed) throw new Error("Cannot register listener to a disposed emitter.");

    // Each registration owns its identity, even when the callback is reused.
    const listener = (data: T) => {
      if(once) this._listeners.delete(listener);
      callback(data);
    };
    this._listeners.add(listener);
    return { dispose: () => this._listeners.delete(listener) };
  }

  public fire(data?: T): void {
    // Additions wait for the next dispatch. Removals take effect immediately.
    for(const listener of [...this._listeners]) {
      if(this._listeners.has(listener)) listener(data);
    }
  }

  public override dispose() {
    this._listeners.clear();
    super.dispose();
  }
}
