import type { World } from "@motive/physics";

/** The accumulator is in fractional steps, independent of the display refresh rate. */
export class Simulation {
  public static readonly stepSeconds = 1 / 120;
  public paused = false;
  private _pending = 0;

  public constructor(
    public readonly world: World,
    private readonly _frozen = false
  ) {
    this.paused = _frozen;
  }

  public advance(seconds: number) {
    if(this._frozen || this.paused || !Number.isFinite(seconds) || seconds <= 0) return;

    this._pending += seconds / Simulation.stepSeconds;
    // Tolerate rounding at exact step boundaries, for example 144 Hz vs 120 Hz.
    const steps = Math.floor(this._pending + 1e-9);
    this._pending -= steps;
    for(let i = 0; i < steps; i++) {
      this.step();
    }
  }

  public step() {
    if(!this._frozen) this.world.step(Simulation.stepSeconds);
  }

  public clear(time = 0) {
    this.world.clear(time);
    this._pending = 0;
  }

  public reset() {
    this._pending = 0;
    this.world.reset();
  }
}
