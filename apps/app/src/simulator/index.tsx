import type { ObjectType } from "./object";

import { Disposable } from "@motive/core";
import { bindTheme } from "@/common/theme";
import { Canvas } from "@/ui/canvas/canvas";
import { objectTools } from "@/ui/object-tools";
import { Panel } from "@/ui/panel/panel";
import { Workbench } from "@/ui/workbench/workbench";
import { $, getLang } from "@/common/i18n";
import IconLight from "@/assets/icons/icon-light.png";
import IconDark from "@/assets/icons/icon-dark.png";

import { Render } from "./render/render";

export class Motive extends Disposable {
  private _canvas: Canvas;
  private _render: Render;
  private _panel: Panel;

  private _selectedObjectId: ObjectType = "ball";

  public constructor(private _root: HTMLElement) {
    super();

    this._init();
    this._initListeners();
  }

  private _init(): void {
    this._initMetadata();
    this._register(bindTheme());

    const workbench = new Workbench(this._root);
    this._canvas = new Canvas(workbench.canvasHost);
    this._render = new Render(this._canvas, workbench.sceneTabs.current);
    this._panel = new Panel(workbench.controlHost);

    const { statusBar } = workbench;
    const showDimensions = () => {
      statusBar.showDimensions(this._canvas.width, this._canvas.height);
    };
    this._register(this._canvas.onLoad(showDimensions));
    this._register(this._canvas.onResize(showDimensions));
    this._register(this._render.onRender(({ fps }) => statusBar.showFPS(fps)));

    // Register object switchers
    for(const { id, icon, disabled } of objectTools) {
      this._panel.addObjectSwitcher(
        id,
        $("obj."+ id),
        icon,
        disabled,
        id === this._selectedObjectId
      );
    }

    // Initialize the control panel
    this._panel.linkRenderer(this._render);
    this._register(workbench.sceneTabs.onDidChange((id) => {
      this._render.showScene(id);
      this._panel.syncPause();
    }));

    this._register(this._panel);
    this._register(this._render);
    this._register(this._canvas);
    this._register(workbench);
  }

  private _initMetadata() {
    document.title = $("app.name");
    document.documentElement.lang = getLang();

    const icons = { light: IconLight, dark: IconDark };
    for(const [scheme, href] of Object.entries(icons)) {
      const icon = (
        <link
          rel="icon"
          href={href}
          media={`(prefers-color-scheme: ${scheme})`}
          type="image/png"/>
      ) as HTMLLinkElement;

      document.head.appendChild(icon);
      this._register({ dispose: () => icon.remove() });
    }
  }

  private _initListeners(): void {
    this._register(this._panel.onSelectedObjectChange((id) => {
      if(id === "ball" || id === "block") this._selectedObjectId = id;
    }));

    this._register(this._canvas.onClick((e) => {
      if(this._render.isMouseMode) return;

      const obj = this._render.addObject(this._selectedObjectId, e.global.x, e.global.y);
      obj.setName("m");
    }));

    this._register(this._canvas.onRefresh(() => {
      this._render.refresh();
    }));
  }
}
