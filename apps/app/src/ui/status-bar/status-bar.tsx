import type { Event } from "@motive/core";
import type { Point } from "@motive/physics";

import { Component, type ComponentLike, type IComponent } from "@motive/ui";
import { getVersionString } from "@/common/global";
import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";
import { formatMeasurement as format } from "@/ui/measurement";
import { modalProvider } from "@/ui/modal/modal-provider";

import { StatusBarButton } from "./status-bar-button";

import "./status-bar.css";

interface IStatusBar extends IComponent {
  showDimensions(width: number, height: number): void
  showCoordinates(point: Point | null): void
  showFPS(fps: number): void
  showZoom(zoom: number | null): void
  onFit: Event<MouseEvent>
}

export class StatusBar extends Component<HTMLElement, Record<string, never>> implements IStatusBar {
  private readonly _dimensions = <span /> as HTMLSpanElement;
  private readonly _coordinates = (
    <span className="status-bar-coordinates"/>
  ) as HTMLSpanElement;
  private readonly _zoom: StatusBarButton;
  private readonly _fpsLabel = <span /> as HTMLSpanElement;

  public constructor(target: ComponentLike) {
    super(<footer className="status-bar"/> as HTMLElement, target, {});

    // UI

    const metrics = <div className="status-bar-metrics"/> as HTMLDivElement;
    this._zoom = this._register(new StatusBarButton(metrics, {
      text: "100%",
      title: $("workbench.fit"),
      ariaLabel: $("workbench.fit")
    }));
    metrics.append(this._fpsLabel);

    this._element.append(
      <div className="status-bar-shortcuts">
        <kbd>1</kbd>{$("obj.ball")}
        <kbd>2</kbd>{$("obj.block")}
      </div>,
      <div className="status-bar-resolution">
        <span>{$("workbench.canvas")}</span>
        {this._dimensions}
        {this._coordinates}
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

  public get onFit() {
    return this._zoom.onClick;
  }

  public showZoom(zoom: number | null) {
    this._zoom.element.hidden = zoom === null;
    if(zoom === null) return;
    const label = this._zoom.element.querySelector("span");
    label.textContent = Math.round(zoom * 100) + "%";
  }

  public showDimensions(width: number, height: number) {
    this._dimensions.textContent = Math.round(width) + " × " + Math.round(height);
  }

  public showCoordinates(point: Point | null) {
    const text = point ? `x ${format(point.x)} m  y ${format(point.y)} m` : "";
    if(this._coordinates.textContent !== text) this._coordinates.textContent = text;
  }

  public showFPS(fps: number) {
    const enabled = Settings.get().getValue("fps");
    const text = enabled ? `FPS: ${fps.toFixed(2)}` : "";
    if(this._fpsLabel.textContent !== text) this._fpsLabel.textContent = text;
  }
}
