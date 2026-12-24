export interface IDisposable {
  dispose(): void
}

export class Disposable implements IDisposable {
  private readonly _store = new Set<IDisposable>();
  protected _isDisposed = false;

  public dispose(): void {
    if(this._isDisposed) return;
    this._isDisposed = true;

    const errors: unknown[] = [];
    for(const item of this._store) {
      try {
        item.dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    this._store.clear();
    if(errors.length) throw new AggregateError(errors, "Failed to dispose resources.");
  }

  protected _register<T extends IDisposable>(item: T): T {
    if(Object.is(item, this)) throw new Error("Cannot register a disposable object to itself.");
    if(this._isDisposed) {
      item.dispose();
    } else {
      this._store.add(item);
    }
    return item;
  }
}
