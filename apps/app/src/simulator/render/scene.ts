import type { IDisposable } from "@motive/core";
import type { CanvasObject } from "@/simulator/object";

import * as PIXI from "pixi.js";

import { World } from "@motive/physics";
import { Simulation } from "@/simulator/simulation";

/** Keep the world and its Pixi objects together while their tab is inactive. */
export class RenderScene implements IDisposable {
  public readonly simulation = new Simulation(new World({ ground: true }));
  public readonly layer = new PIXI.Container();
  public readonly objects = new Map<PIXI.Container, CanvasObject>();

  public add(obj: CanvasObject) {
    this.objects.set(obj.obj, obj);
    this.layer.addChild(obj.obj);
  }

  public remove(obj: CanvasObject) {
    if(!this.objects.delete(obj.obj)) return;
    this.simulation.world.removeBody(obj.body);
    obj.dispose();
  }

  public clear() {
    for(const obj of this.objects.values()) {
      this.remove(obj);
    }
    this.simulation.reset();
  }

  public dispose() {
    this.clear();
    this.layer.destroy();
  }
}
