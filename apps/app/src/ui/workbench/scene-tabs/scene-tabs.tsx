import type { SceneManager } from "@/simulator/scene/scene-manager";

import { LayoutTemplate, Plus } from "lucide";

import { Emitter, type Event } from "@motive/core";
import {
  Button,
  Component,
  type ComponentLike,
  type IComponent,
  listen
} from "@motive/ui";
import { $ } from "@/common/i18n";

import { openMenu } from "../menu";
import { SceneTab } from "./scene-tab";
import { SceneTabDrag } from "./scene-tab-drag";

import "./scene-tabs.css";

interface ISceneTabs extends IComponent<HTMLDivElement> {
  readonly current: number | null
  open(scene?: number): void
  create(button: HTMLElement): void

  onDidChange: Event<number | null>
}

let nextPanelId = 0;

/** All scene tabs share one canvas. Only the active tab labels it. */
export class SceneTabs extends Component<HTMLDivElement> implements ISceneTabs {
  private readonly _onDidChange = this._register(new Emitter<number | null>());
  private readonly _tabs: SceneTab[] = [];
  private readonly _list: HTMLDivElement;
  private readonly _drag: SceneTabDrag;
  private _current?: SceneTab;

  public constructor(
    target: ComponentLike,
    private readonly _panel: HTMLElement,
    private readonly _scenes: SceneManager
  ) {
    super(<div className="scene-tabs"/> as HTMLDivElement, target, {});

    // Tab List

    _panel.id ||= "scene-panel-" + ++nextPanelId;
    _panel.setAttribute("role", "tabpanel");
    this._list = (
      <div
        className="scene-tab-list"
        role="tablist"
        aria-label={$("workbench.scene")}/>
    ) as HTMLDivElement;
    this._element.append(this._list);
    this._initScrolling();
    this._register({
      dispose: () => {
        for(const tab of this._tabs) {
          tab.dispose();
        }
      }
    });

    // New Scene

    const create = this._register(new Button(this, {
      icon: Plus,
      ariaLabel: $("workbench.new-scene"),
      size: "small",
      variant: "ghost"
    }));
    create.element.title = $("workbench.new-scene");
    this._register(create.onClick(() => this.create(create.element)));

    this._register(_scenes.onDidChange((change) => {
      if(change !== "catalog") return;
      for(const tab of [...this._tabs]) {
        const scene = _scenes.get(tab.scene);
        if(scene) {
          tab.updateLabel(_scenes.isDirty(scene));
        } else {
          this._close(tab);
        }
      }
    }));

    // Tab Actions

    this._drag = this._register(new SceneTabDrag(this._list));
    this._register(this._drag.onDidMove(({ from, to }) => {
      this._move(from, to);
    }));
    this._register(listen(this._list, "click", (event) => {
      const tab = this._find(event);
      if(tab) this._select(tab);
    }));
    this._register(listen(this._list, "auxclick", (event) => {
      if(event.button !== 1) return;
      const tab = this._find(event);
      if(tab) this._close(tab);
    }));
    this._register(listen(this._list, "keydown", (event) => {
      this._navigate(event);
    }));
  }

  public get current() {
    return this._current?.scene ?? null;
  }

  public get onDidChange() {
    return this._onDidChange.event;
  }

  public create(button: HTMLElement) {
    const { templates } = this._scenes;
    if(templates.length === 1) {
      this.open();
      return;
    }

    openMenu(button, templates.map((source) => ({
      text: source.name,
      icon: LayoutTemplate,
      action: () => this.open(this._scenes.create({ source }).id)
    })));
  }

  public open(scene = this._scenes.create().id) {
    const existing = this._tabs.find((tab) => tab.scene === scene);
    if(existing) {
      this._select(existing);
      return;
    }

    const item = this._scenes.get(scene);
    if(!item) return;

    const tab = new SceneTab(this._list, {
      scene: item,
      panelId: this._panel.id
    });
    tab.updateLabel(this._scenes.isDirty(item));
    tab.onClose(() => this._close(tab));
    this._tabs.push(tab);
    this._select(tab);
  }

  private _initScrolling() {
    this._register(listen(this._list, "wheel", (event) => {
      if(event.ctrlKey || event.shiftKey || event.deltaX) return;
      if(this._list.scrollWidth <= this._list.clientWidth) return;
      event.preventDefault();
      this._list.scrollLeft += event.deltaY;
    }));

    if(typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if(this._current) this._reveal(this._current, false);
    });
    observer.observe(this._list);
    this._register({ dispose: () => observer.disconnect() });
  }

  private _find(event: MouseEvent | KeyboardEvent) {
    return this._tabs.find((tab) => tab.label.contains(event.target as Node));
  }

  private _select(tab?: SceneTab) {
    if(this._current === tab) {
      if(tab) this._reveal(tab);
      return;
    }
    if(this._current) this._current.selected = false;
    this._current = tab;
    if(tab) {
      tab.selected = true;
      this._panel.setAttribute("aria-labelledby", tab.label.id);
      this._reveal(tab);
    } else {
      this._panel.removeAttribute("aria-labelledby");
    }
    this._scenes.activate(this.current);
    this._onDidChange.fire(this.current);
  }

  private _reveal(tab: SceneTab, focus = true) {
    if(focus) tab.label.focus({ preventScroll: true });
    tab.element.scrollIntoView?.({ inline: "nearest", block: "nearest" });
  }

  private _close(tab: SceneTab) {
    this._drag.cancel();
    const index = this._tabs.indexOf(tab);
    this._tabs.splice(index, 1);
    if(tab === this._current) {
      this._select(this._tabs[index] ?? this._tabs[index - 1]);
    }
    tab.dispose();
  }

  private _move(from: number, to: number) {
    if(from === to) return;
    const [tab] = this._tabs.splice(from, 1);
    this._tabs.splice(to, 0, tab);
    const next = this._tabs[to + 1];
    this._list.insertBefore(tab.element, next?.element ?? null);
    if(tab.selected) {
      this._reveal(tab);
    } else {
      this._current.label.focus({ preventScroll: true });
    }
  }

  private _navigate(event: KeyboardEvent) {
    const tab = this._find(event);
    if(!tab || event.altKey || event.metaKey) return;
    const index = this._tabs.indexOf(tab);
    const count = this._tabs.length;
    let next: number;
    switch(event.key) {
      case "ArrowLeft":
        next = (index + count - 1) % count;
        break;
      case "ArrowRight":
        next = (index + 1) % count;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = count - 1;
        break;
      case "Delete":
        event.preventDefault();
        this._close(tab);
        return;
      default:
        return;
    }

    event.preventDefault();
    if(event.ctrlKey && event.shiftKey) {
      this._move(index, next);
    } else {
      this._select(this._tabs[next]);
    }
  }
}
