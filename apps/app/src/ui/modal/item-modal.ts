import { type ComponentLike, Form, type IModal, Modal } from "@motive/ui";
import { $ } from "@/common/i18n";

import { formMessages } from "./form-messages";

interface RenameItem {
  action: "rename"
  name: string
  nameTaken(name: string): boolean
  submit(name: string): void
}

interface DeleteItem {
  action: "delete"
  name: string
  submit(): void
}

type ItemAction = RenameItem | DeleteItem;

interface IItemModal extends IModal<ItemAction> {
  show(data: ItemAction): void
}

/** Rename or confirm deletion of a scene, template or snapshot. */
export class ItemModal extends Modal<ItemAction> implements IItemModal {
  private readonly _form: Form<{ name: string }>;
  private readonly _message = document.createElement("p");
  private _item?: ItemAction;

  public constructor(target: ComponentLike) {
    super(target, {
      id: "item",
      closeLabel: $("common.close"),
      title: "",
      width: 400,
      height: 180
    });

    // UI

    this._form = this._register(new Form(this._container, {
      layout: "vertical",
      messages: formMessages
    }));
    this._container.append(this._message);

    // Footer Actions

    const rename = this._addFooterButton("rename", {
      text: $("workbench.rename"),
      color: "primary"
    }, "right", () => this._form.submit());

    const remove = this._addFooterButton("delete", {
      text: $("workbench.delete"),
      color: "danger"
    }, "right", () => {
      if(this._item?.action !== "delete") return;
      const item = this._item;
      this.close();
      item.submit();
    });

    this._addFooterButton("cancel", {
      text: $("modal.settings.cancel"),
      variant: "outline"
    }, "right", () => this.close());

    // Modal Lifecycle

    this._register(this.onShow((item) => {
      this._item = item;
      this._setTitle($("workbench."+ item.action));
      const edit = item.action === "rename";
      rename.element.hidden = !edit;
      remove.element.hidden = edit;
      this._form.element.hidden = !edit;
      this._message.hidden = edit;

      if(edit) {
        this._editName(item);
      } else {
        const message = $("workbench.confirm-delete");
        this._message.textContent = message.replace("{name}", () => item.name);
      }
    }));

    this._register(this._form.onSubmit(({ name }) => {
      if(this._item?.action !== "rename") return;
      const item = this._item;
      this.close();
      item.submit(name.trim());
    }));

    this._register(this.onClose(() => {
      this._item = undefined;
      this._form.unregisterList();
    }));
  }

  private _editName({ name, nameTaken }: RenameItem) {
    this._form.registerList({
      name: {
        name: $("workbench.name"),
        required: true,
        validator: (value) => {
          if(!value.trim()) return $("form.required");
          return nameTaken(value.trim()) ? $("form.duplicate-name") : null;
        },
        controlOptions: { type: "text", maxLength: 64 }
      }
    }, { name });
    this._form.focus("name");
    this._form.element.querySelector("input").select();
  }
}
