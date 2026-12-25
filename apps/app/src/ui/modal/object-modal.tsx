import type { CanvasObject, ObjectSettings } from "@/simulator/object";

import { Check, SlidersHorizontal, Trash2 } from "lucide";

import { type ComponentLike, Form, type IModal, Modal } from "@motive/ui";
import { $ } from "@/common/i18n";

import { formMessages } from "./form-messages";
import { getObjectFields } from "./object-fields";

interface ObjectModalData {
  obj: CanvasObject
  remove: (obj: CanvasObject) => void
}

interface IObjectModal extends IModal<ObjectModalData> {
  show(data: ObjectModalData): void
}

export class ObjectModal extends Modal<ObjectModalData> implements IObjectModal {
  private _data: ObjectModalData | null = null;
  private readonly _form: Form<ObjectSettings>;

  public constructor(target: ComponentLike) {
    super(target, {
      closeLabel: $("common.close"),
      id: "object-settings",
      title: "",
      icon: SlidersHorizontal
    });

    // Footer Actions

    this._addFooterButton("save", {
      text: $("modal.object.save"),
      color: "primary",
      icon: Check
    }, "right", () => this._save());

    this._addFooterButton("cancel", {
      text: $("modal.object.cancel"),
      variant: "outline"
    }, "right", () => this.close());

    this._addFooterButton("delete", {
      text: $("modal.object.delete"),
      color: "danger",
      variant: "outline",
      icon: Trash2
    }, "left", () => this._deleteObject());

    // Object Form

    this._form = this._register(new Form<ObjectSettings>(this._container, {
      messages: formMessages
    }));

    // Modal Lifecycle

    this._register(this.onShow((data) => {
      this._data = data;
      const { obj } = data;
      this._setTitle($("obj."+ obj.type));
      this._form.registerList(getObjectFields(obj.type), obj.getSettings());
    }));

    this._register(this.onClose(() => {
      this._data = null;
      this._form.unregisterList();
    }));
  }

  private _save(): void {
    const values = this._form.submit();
    if(!values) return;
    this._data.obj.applySettings(values);
    this.close();
  }

  private _deleteObject(): void {
    this._data.remove(this._data.obj);
    this.close();
  }
}
