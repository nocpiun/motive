import type { ObjectSettingsList } from "@/common/settings";
import type { ComponentLike } from "@/ui/ui";
import type { CanvasObject } from "@/simulator/object";

import { Check, SlidersHorizontal, Trash2 } from "lucide";

import { Form } from "@/ui/form/form";
import { $ } from "@/common/i18n";

import { Modal } from "./modal";

interface ObjectModalData {
	id: string
	obj: CanvasObject
	items: ObjectSettingsList
	remove: (obj: CanvasObject) => void
}

export class ObjectModal extends Modal<ObjectModalData> {
	private _data: ObjectModalData | null = null;
	private _form: Form;

	public constructor(target: ComponentLike) {
		super(target, { id: "object-settings", title: "", icon: SlidersHorizontal });

		this._addFooterButton("save", { text: $("modal.object.save"), variant: "success", icon: Check }, "right", () => this._save());
		this._addFooterButton("cancel", { text: $("modal.object.cancel"), variant: "secondary" }, "right", () => this.close());
		this._addFooterButton("delete", { text: $("modal.object.delete"), variant: "danger", icon: Trash2 }, "left", () => this._deleteObject());

		// UI

		this._form = this._register(new Form(this._container));

		this._register(this.onShow((data) => {
			this._data = data;

			this._setTitle($("obj."+ data.id));

			this._form.registerList(data.items);
		}));

		this._register(this.onClose(() => {
			this._data = null;
			this._form.unregisterList();
		}));
	}

	private _save(): void {
		const items = this._form.submit();
		if(!items) return;
		this._data.obj.applySettings(items);
		this.close();
	}

	private _deleteObject(): void {
		this._data.remove(this._data.obj);
		this.close();
	}
}
