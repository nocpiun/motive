import type { ContextMenuItemInfo } from "@motive/ui";
import type { Scene } from "@/simulator/scene/scene";
import type { SceneManager } from "@/simulator/scene/scene-manager";

import {
  Copy,
  FilePlus2,
  LayoutTemplate,
  Pencil,
  Save,
  Trash2
} from "lucide";

import { Disposable, Emitter, type Event, type IDisposable } from "@motive/core";
import { $ } from "@/common/i18n";
import { modalProvider } from "@/ui/modal/modal-provider";
import { toastProvider } from "@/ui/toast";

export interface IDocumentActions extends IDisposable {
  readonly scenes: SceneManager

  open(scene: Scene): void
  save(scene?: Scene): void
  newTemplate(): void
  templateMenu(): ContextMenuItemInfo[]
  menu(source: Scene): ContextMenuItemInfo[]

  onDidOpen: Event<number>
}

export class DocumentActions extends Disposable implements IDocumentActions {
  private readonly _onDidOpen = this._register(new Emitter<number>());

  public constructor(public readonly scenes: SceneManager) {
    super();

    // Storage Errors

    this._register(scenes.onStorageError(() => {
      toastProvider.showTitleToast(
        $("workbench.file"),
        $("workbench.storage-error"),
        5000,
        "danger"
      );
    }));

    // Unsaved Changes

    const confirm = (event: BeforeUnloadEvent) => event.preventDefault();
    const sync = () => {
      if(scenes.hasUnsavedChanges) {
        window.addEventListener("beforeunload", confirm);
      } else {
        window.removeEventListener("beforeunload", confirm);
      }
    };
    sync();
    this._register(scenes.onDidChange((change) => {
      if(change === "catalog") sync();
    }));
    this._register({
      dispose: () => window.removeEventListener("beforeunload", confirm)
    });
  }

  public get onDidOpen() {
    return this._onDidOpen.event;
  }

  public open(scene: Scene) {
    this._onDidOpen.fire(scene.id);
  }

  public save(scene = this.scenes.active) {
    if(!scene || !this.scenes.save(scene)) return;
    toastProvider.showTitleToast(
      scene.name,
      $("workbench.saved"),
      2500,
      "success"
    );
  }

  public newTemplate() {
    this.open(this.scenes.create({ template: true }));
  }

  public templateMenu(): ContextMenuItemInfo[] {
    const source = this.scenes.active;
    return [
      {
        text: $("workbench.new-template"),
        icon: LayoutTemplate,
        action: () => this.newTemplate()
      },
      {
        text: $("workbench.from-environment"),
        hidden: !source,
        action: () => this.open(this.scenes.create({
          source,
          template: true,
          empty: true
        }))
      },
      {
        text: $("workbench.from-scene"),
        hidden: !source,
        action: () => this.open(this.scenes.create({ source, template: true }))
      }
    ];
  }

  public menu(source: Scene): ContextMenuItemInfo[] {
    const { template, readOnly, name } = source;

    return [
      {
        text: $("workbench.from-template"),
        icon: FilePlus2,
        hidden: !template,
        action: () => this.open(this.scenes.create({ source }))
      },
      {
        text: $("workbench.save-scene"),
        icon: Save,
        hidden: template,
        action: () => this.save(source)
      },
      {
        text: $("workbench.rename"),
        icon: Pencil,
        hidden: readOnly,
        action: () => modalProvider.open("item", {
          action: "rename",
          name,
          nameTaken: (value: string) => this.scenes.nameTaken(source, value),
          submit: (value: string) => this.scenes.rename(source, value)
        })
      },
      {
        text: $("workbench.duplicate"),
        icon: Copy,
        hidden: !template,
        action: () => this.open(this.scenes.create({ source, template: true }))
      },
      { separator: true, hidden: readOnly },
      {
        text: $("workbench.delete"),
        icon: Trash2,
        hidden: readOnly,
        action: () => modalProvider.open("item", {
          action: "delete",
          name,
          submit: () => this.scenes.remove(source)
        })
      }
    ];
  }
}
