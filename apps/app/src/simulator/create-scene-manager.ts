import { $ } from "@/common/i18n";

import { SceneManager } from "./scene/scene-manager";

export function createSceneManager(storage?: Storage) {
  return new SceneManager({
    scene: $("workbench.scene"),
    template: $("workbench.template"),
    builtIn: $("workbench.default-template"),
    snapshot: $("workbench.snapshot"),
    ball: $("obj.ball"),
    block: $("obj.block")
  }, storage);
}
