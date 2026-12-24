import type { CanvasObject, ObjectSettings } from "@/simulator/object";
import { type ComponentLike, Form, Modal } from "@motive/ui";

import { Check, SlidersHorizontal, Trash2 } from "lucide";

import { $ } from "@/common/i18n";
import { formMessages } from "./form-messages";
import { getObjectFields } from "./object-fields";

interface ObjectModalData {
  obj: CanvasObject
  remove: (obj: CanvasObject) => void
}

export class ObjectModal extends Modal<ObjectModalData> {
  private _data: ObjectModalData | null = null;
  private readonly _form: Form<ObjectSettings>;

  public constructor(target: ComponentLike) {
    super(target, { closeLabel: $("common.close"), id: "object-settings", title: "", icon: SlidersHorizontal });

    this._addFooterButton("save", { text: $("modal.object.save"), color: "primary", icon: Check }, "right", () => this._save());
    this._addFooterButton("cancel", { text: $("modal.object.cancel"), variant: "outline" }, "right", () => this.close());
    this._addFooterButton("delete", { text: $("modal.object.delete"), color: "danger", variant: "outline", icon: Trash2 }, "left", () => this._deleteObject());

    // UI

    this._form = this._register(new Form<ObjectSettings>(this._container, { messages: formMessages }));

    this._register(this.onShow((data) => {
      this._data = data;

      this._setTitle($("obj."+ data.obj.type));
      this._form.registerList(getObjectFields(data.obj.type), data.obj.getSettings());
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
