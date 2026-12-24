import type { Body } from "@motive/physics";
import type { ObjectSettingsList } from "@/common/settings";

import * as PIXI from "pixi.js";

import { generateRandomID } from "@motive/core";
import { katexItalic } from "@motive/fonts";
import { $ } from "@/common/i18n";

import { colors } from "./render/colors";
import { Viewport } from "./render/viewport";

export type ObjectType = "ball" | "block";
export type Tool = ObjectType | "board" | "slope" | "rope" | "pole" | "spring" | "arc" | "fixed";

/** A Pixi view and editable label for one physical body. Geometry is in metres. */
export class CanvasObject {
  public readonly id = generateRandomID();
  public readonly obj = new PIXI.Graphics();
  public readonly type: ObjectType;
  private readonly _label = new PIXI.Text({
    text: "",
    anchor: .5,
    style: { fontFamily: katexItalic.family, fontSize: 20, fill: colors.white }
  });

  public constructor(public readonly body: Body) {
    const { shape, halfWidth, halfHeight } = body;
    const scale = Viewport.pixelsPerMeter;
    if(shape.type === "circle") {
      this.type = "ball";
      this.obj.circle(0, 0, shape.radius * scale).fill(colors.black);
    } else {
      this.type = "block";
      this.obj.rect(-halfWidth * scale, -halfHeight * scale, shape.width * scale, shape.height * scale).fill(colors.wood);
    }

    this.obj.eventMode = "static";
    this.obj.interactiveChildren = false;
    this.obj.addChild(this._label);
  }

  public draw(x: number, y: number, pixelsPerMeter: number) {
    this.obj.position.set(x, y);
    this.obj.scale.set(pixelsPerMeter / Viewport.pixelsPerMeter);
  }

  public get name() {
    return this._label.text;
  }

  public setName(name: string) {
    this._label.text = name;
  }

  public getSettingsList(): ObjectSettingsList {
    return {
      name: {
        name: $("modal.object."+ this.type +".name"),
        value: this.name,
        controlOptions: { type: "text", maxLength: 1 }
      },
      mass: {
        name: $("modal.object."+ this.type +".mass"),
        description: "m / kg",
        value: this.body.mass,
        controlOptions: { type: "number", minValue: Number.MIN_VALUE }
      }
    };
  }

  public applySettings(settings: ObjectSettingsList) {
    this.body.mass = settings.mass.value;
    this.setName(settings.name.value);
  }

  public dispose() {
    this.obj.destroy({ children: true });
  }
}
