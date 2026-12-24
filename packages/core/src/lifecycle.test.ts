import { describe, expect, it, vi } from "vitest";

import { Emitter } from "./event";
import { Disposable, type IDisposable } from "./lifecycle";

class Owner extends Disposable {
  public add(item: IDisposable) {
    this._register(item);
  }
}

describe("resource ownership", () => {
  it("disposes once, including reentrant disposal and late registrations", () => {
    const owner = new Owner();
    const first = { dispose: vi.fn(() => owner.dispose()) };
    const late = { dispose: vi.fn() };
    owner.add(first);
    owner.add(first);
    owner.dispose();
    owner.dispose();
    owner.add(late);
    expect(first.dispose).toHaveBeenCalledTimes(1);
    expect(late.dispose).toHaveBeenCalledTimes(1);
  });

  it("continues cleanup if a child fails and rejects self-registration", () => {
    const owner = new Owner();
    expect(() => owner.add(owner)).toThrow();
    const last = { dispose: vi.fn() };
    owner.add({ dispose: () => { throw new Error("child failed"); } });
    owner.add(last);
    expect(() => owner.dispose()).toThrow(AggregateError);
    owner.dispose();
    expect(last.dispose).toHaveBeenCalledTimes(1);
  });

  it("keeps separate registrations of one callback independent", () => {
    const emitter = new Emitter<number>();
    const fn = vi.fn();
    const regular = emitter.event(fn);
    emitter.onceEvent(fn);
    emitter.fire(1);
    emitter.fire(2);
    regular.dispose();
    regular.dispose();
    emitter.fire(3);
    expect(fn.mock.calls).toEqual([[1], [1], [2]]);
    expect(fn).not.toHaveProperty("disposable");
  });

  it("removes one-shot listeners before nested fire and skips removed listeners", () => {
    const emitter = new Emitter<number>();
    const values: number[] = [];
    emitter.onceEvent((value) => {
      values.push(value);
      if(value === 1) emitter.fire(2);
    });
    emitter.event(() => removed.dispose());
    const removed = emitter.event(() => values.push(3));
    emitter.fire(1);
    expect(values).toEqual([1]);
  });

  it("does not run new listeners until the next fire or allow registration after disposal", () => {
    const emitter = new Emitter<void>();
    const subscribe = emitter.event;
    const fn = vi.fn();
    subscribe(() => subscribe(fn));
    emitter.fire();
    expect(fn).not.toHaveBeenCalled();
    emitter.fire();
    expect(fn).toHaveBeenCalledTimes(1);
    emitter.dispose();
    expect(() => subscribe(fn)).toThrow();
  });
});
