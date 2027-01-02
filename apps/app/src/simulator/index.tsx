import { Disposable } from "@motive/core";
import { listen } from "@motive/ui";
import IconDark from "@/assets/icons/icon-dark.png";
import IconLight from "@/assets/icons/icon-light.png";
import { $, getLang } from "@/common/i18n";
import { bindTheme } from "@/common/theme";
import { Canvas } from "@/ui/canvas/canvas";
import { modalProvider } from "@/ui/modal/modal-provider";
import { Panel } from "@/ui/panel/panel";
import { Workbench } from "@/ui/workbench/workbench";

import { createSceneManager } from "./create-scene-manager";
import { Render } from "./render/render";

export class Motive extends Disposable {
  public constructor(root: HTMLElement) {
    super();
    this._initMetadata();
    this._register(bindTheme());

    const scenes = createSceneManager(window.localStorage);
    const workbench = new Workbench(root, scenes);
    const canvas = new Canvas(workbench.canvasHost);
    const render = new Render(canvas, scenes);
    const panel = new Panel(workbench.controlHost, scenes);

    this._register(panel.onRevealScene(() => workbench.revealPanel("scene")));
    this._register(panel.onImport(() => modalProvider.open("import", { renderer: render })));
    this._register(canvas.onContextMenu((event) => {
      const viewport = render.current?.viewport;
      if(!viewport) return;
      const rect = canvas.element.getBoundingClientRect();
      const point = viewport.toWorld({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      });
      const snap = scenes.active.view.snap && !event.altKey;
      const target = snap ? viewport.snap(point) : point;
      workbench.commands.contextMenu(event, point, target);
    }));

    this._register(workbench.commands.onViewAction((action) => {
      if(action === "fit") {
        render.fit();
      } else {
        render.zoom(action === "in" ? 1.25 : .8);
      }
    }));
    this._initMetrics(workbench, render);
    this._initPointer(workbench, render);

    // Release graphics before Pixi destroys the canvas and its stage.
    this._register(panel);
    this._register(render);
    this._register(canvas);
    this._register(workbench);
    this._register(scenes);
  }

  private _initMetrics(workbench: Workbench, render: Render) {
    const { canvas } = render;
    const { statusBar } = workbench;
    const dimensions = () => statusBar.showDimensions(canvas.width, canvas.height);
    this._register(canvas.onLoad(dimensions));
    this._register(canvas.onResize(dimensions));

    let lastUpdate = 0;
    this._register(render.onRender(({ fps }) => {
      const now = performance.now();
      if(now - lastUpdate < 100) return;

      lastUpdate = now;
      statusBar.showFPS(fps);
      const scene = render.current?.scene;
      if(scene && (!scene.paused || scene.selected?.body.held)) workbench.updateMotion();
    }));
  }

  private _initPointer(workbench: Workbench, render: Render) {
    const { element } = render.canvas;
    const { statusBar } = workbench;
    let pointer: PointerEvent | undefined;

    const update = () => {
      const view = render.current?.viewport;
      if(!view || !pointer) {
        statusBar.showCoordinates(null);
        return;
      }
      const rect = element.getBoundingClientRect();
      statusBar.showCoordinates(view.toWorld({
        x: pointer.clientX - rect.left,
        y: pointer.clientY - rect.top
      }));
    };

    this._register(listen(element, "pointermove", (event) => {
      pointer = event;
      update();
    }));
    this._register(listen(element, "pointerleave", () => {
      pointer = undefined;
      update();
    }));
    this._register(render.onDidZoom((zoom) => {
      statusBar.showZoom(zoom);
      update();
    }));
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
}
