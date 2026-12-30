import { Check, Settings as SettingsIcon } from "lucide";

import { type ComponentLike, Form, type IModal, Modal } from "@motive/ui";
import { type LocalSettings, Settings } from "@/common/settings";
import { applyTheme } from "@/common/theme";
import { toastProvider } from "@/ui/toast";
import { $ } from "@/common/i18n";
import defaultLocalSettings from "@/assets/default-local-settings";

import { formMessages } from "./form-messages";
import { settingsFields } from "./settings-fields";

interface ISettingsModal extends IModal {
  show(): void
}

export class SettingsModal extends Modal implements ISettingsModal {
  private readonly _form: Form<LocalSettings>;
  private readonly _settings = Settings.get();

  public constructor(target: ComponentLike) {
    super(target, {
      closeLabel: $("common.close"),
      id: "settings",
      title: $("modal.settings.title"),
      icon: SettingsIcon,
      height: 524
    });

    // Footer Actions

    this._addFooterButton("save", {
      text: $("modal.settings.save"),
      color: "primary",
      icon: Check
    }, "right", () => this._save());

    this._addFooterButton("cancel", {
      text: $("modal.settings.cancel"),
      variant: "outline"
    }, "right", () => this.close());

    this._addFooterButton("recover", {
      text: $("modal.settings.recover"),
      variant: "ghost"
    }, "left", () => this._recoverDefault());

    // Settings Form

    this._form = this._register(new Form<LocalSettings>(this._container, {
      messages: formMessages,
      groups: [
        {
          title: $("settings.group.interface"),
          fields: ["language", "layout", "darkMode", "fps"]
        },
        {
          title: $("settings.group.environment"),
          fields: ["wallMode", "gravity", "friction", "damping", "stableVelocity"]
        }
      ]
    }));

    // Event Listeners

    this._register(this.onShow(() => {
      this._form.registerList(settingsFields, this._settings.getValues());
    }));

    this._register(this._form.onDidChange(({ key, value }) => {
      if(key === "darkMode") applyTheme(value === true);
    }));

    this._register(this.onClose(() => {
      this._form.unregisterList();
      applyTheme(this._settings.getValue("darkMode"));
    }));

    this._register(this._settings.onDidChange(({ key }) => {
      if(key === "language") {
        window.location.reload();
      }
    }));
  }

  private _save(): void {
    const values = this._form.submit();
    if(!values) return;

    this._settings.setValues(values);
    this.close();

    toastProvider.showTitleToast(
      $("modal.settings.title"),
      $("modal.settings.saved"),
      3000,
      "success"
    );
  }

  private _recoverDefault(): void {
    this._form.setValues(defaultLocalSettings);
    applyTheme(defaultLocalSettings.darkMode);
  }
}
