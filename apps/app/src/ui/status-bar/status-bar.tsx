import { Component, type ComponentLike, type IComponent } from "@motive/ui";
import { getVersionString } from "@/common/global";
import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";
import { modalProvider } from "@/ui/modal/modal-provider";

import { StatusBarButton } from "./status-bar-button";

import "./status-bar.css";

interface IStatusBar extends IComponent {
  showDimensions(width: number, height: number): void
  showFPS(fps: number): void
}

export class StatusBar extends Component<HTMLElement, Record<string, never>> implements IStatusBar {
  private readonly _dimensions = <span /> as HTMLSpanElement;
  private readonly _fpsLabel = <span /> as HTMLSpanElement;

  public constructor(target: ComponentLike) {
    super(<footer className="status-bar"/> as HTMLElement, target, {});

    // UI

    const metrics = <div className="status-bar-metrics"/> as HTMLDivElement;
    metrics.append(this._fpsLabel);

    this._element.append(
      <div className="status-bar-shortcuts">
        <kbd>1</kbd>{$("obj.ball")}
        <kbd>2</kbd>{$("obj.block")}
      </div>,
      <div className="status-bar-resolution">
        <span>{$("workbench.canvas")}</span>
        {this._dimensions}
      </div>,
      metrics
    );

    // Version

    const commit: string = import.meta.env.VITE_COMMIT_HASH;
    const text = getVersionString() + (commit ? " " + commit.slice(0, 7) : "");
    const version = this._register(new StatusBarButton(metrics, {
      text,
      title: commit,
      ariaLabel: $("panel.tooltip.about") + " " + text
    }));

    version.element.setAttribute("aria-haspopup", "dialog");
    this._register(version.onClick(() => modalProvider.open("about")));
  }

  public showDimensions(width: number, height: number) {
    this._dimensions.textContent = Math.round(width) + " × " + Math.round(height);
  }

  public showFPS(fps: number) {
    const enabled = Settings.get().getValue("fps");
    const text = enabled ? `FPS: ${fps.toFixed(2)}` : "";
    if(this._fpsLabel.textContent !== text) this._fpsLabel.textContent = text;
  }
}
