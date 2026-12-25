import type { CanvasObject, ObjectSettings } from "@/simulator/object";

import { Box, Check } from "lucide";

import {
  type ComponentLike,
  Form,
  type IModal,
  listen,
  Modal
} from "@motive/ui";
import { $ } from "@/common/i18n";

import { formMessages } from "./form-messages";
import { getObjectFields } from "./object-fields";

interface ManagerModalData {
  objects: CanvasObject[]
}

interface ObjectEntry {
  object: CanvasObject
  row: HTMLDivElement
  draft?: ObjectSettings
}

interface IManagerModal extends IModal<ManagerModalData> {
  show(data: ManagerModalData): void
}

export class ManagerModal extends Modal<ManagerModalData> implements IManagerModal {
  private readonly _entries = new Map<string, ObjectEntry>();
  private readonly _list: HTMLDivElement;
  private readonly _form: Form<ObjectSettings>;
  private _current: ObjectEntry | null = null;

  public constructor(target: ComponentLike) {
    super(target, {
      closeLabel: $("common.close"),
      id: "manager",
      title: $("modal.manager.title"),
      icon: Box,
      width: 600
    });

    // Footer Actions

    this._addFooterButton("save", {
      text: $("modal.manager.save"),
      color: "primary",
      icon: Check
    }, "right", () => this._save());

    this._addFooterButton("apply", {
      text: $("modal.manager.apply"),
      color: "primary",
      variant: "outline"
    }, "right", () => this._apply());

    this._addFooterButton("cancel", {
      text: $("modal.manager.cancel"),
      variant: "outline"
    }, "right", () => this.close());

    // Object Editor

    this._list = this._container.appendChild(
      <div className="object-list"/> as HTMLDivElement
    );
    this._form = this._register(new Form<ObjectSettings>(this._container, {
      messages: formMessages
    }));

    // Event Listeners

    this._register(listen(this._list, "click", (event) => {
      const row = (event.target as Element).closest<HTMLElement>(".object-list-item");
      if(row) this._select(this._entries.get(row.dataset.id));
    }));

    this._register(this.onShow(({ objects }) => this._showObjects(objects)));
    this._register(this.onClose(() => {
      this._current = null;
      this._entries.clear();
      this._list.replaceChildren();
      this._form.unregisterList();
    }));
  }

  private _showObjects(objects: CanvasObject[]) {
    for(const object of objects) {
      const row = (
        <div className="object-list-item" data-id={object.id}>
          <span className="object-name">{object.name}</span>
          <span className="object-id">ID: {object.id}</span>
        </div>
      ) as HTMLDivElement;

      this._list.appendChild(row);
      this._entries.set(object.id, { object, row });
    }

    if(objects.length) this._select(this._entries.get(objects[0].id));
  }

  private _select(entry: ObjectEntry) {
    if(entry === this._current) return;
    if(this._current) {
      const draft = this._form.readValues();
      if(!draft) return;
      this._current.draft = draft;
      this._current.row.classList.remove("active");
    }

    this._current = entry;
    entry.row.classList.add("active");
    this._form.registerList(
      getObjectFields(entry.object.type),
      entry.draft ?? entry.object.getSettings()
    );
  }

  /** Apply commits only the visible object. Cancel discards any remaining drafts. */
  private _apply() {
    if(!this._current) return false;
    const values = this._form.submit();
    if(!values) return false;

    const { object, row } = this._current;
    object.applySettings(values);
    row.querySelector(".object-name").textContent = object.name;
    this._current.draft = undefined;
    return true;
  }

  private _save() {
    if(this._current && !this._apply()) return;
    for(const { object, draft } of this._entries.values()) {
      if(draft) object.applySettings(draft);
    }
    this.close();
  }
}
