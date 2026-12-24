import { type ComponentLike, Form, Modal } from "@motive/ui";

import { Check, Settings as SettingsIcon } from "lucide";

import { type GlobalSettingsList, Settings, SettingsType } from "@/common/settings";
import { toastProvider } from "@/ui/toast";
import { $ } from "@/common/i18n";
import defaultLocalSettings from "@/assets/default-local-settings";

export class SettingsModal extends Modal {
  private _form: Form;
  private _settings: Settings = Settings.get();

  public constructor(target: ComponentLike) {
    super(target, { closeLabel: $("common.close"), id: "settings", title: $("modal.settings.title"), icon: SettingsIcon });

    this._addFooterButton("save", { text: $("modal.settings.save"), color: "primary", icon: Check }, "right", () => this._save());
    this._addFooterButton("cancel", { text: $("modal.settings.cancel"), variant: "outline" }, "right", () => this.close());
    this._addFooterButton("recover", { text: $("modal.settings.recover"), variant: "ghost" }, "left", () => this._recoverDefault());

    // UI

    this._form = this._register(new Form(this._container));

    this._register(this.onShow(() => {
      this._form.registerList(this._settings.getList(SettingsType.LOCAL));
    }));

    this._register(this.onClose(() => this._form.unregisterList()));

    this._register(this._settings.onDidChange(({ key }) => {
      if(key === "language") {
        window.location.reload();
      }
    }));
  }

  private _save(): void {
    const unsavedSettings = this._form.submit() as GlobalSettingsList;
    if(!unsavedSettings) return;

    this._settings.storeList(unsavedSettings);
    this.close();

    toastProvider.showTitleToast("设置", "保存成功", 3000, "success");
  }

  private _recoverDefault(): void {
    this._form.registerList(defaultLocalSettings);
  }
}
