import { generateRandomID, type IDisposable } from "@motive/core";

import { Provider } from "../provider";
import { Toast, type ToastVariant } from "./toast";

export interface IToastProvider extends IDisposable {
  showToast(text: string, delay?: number, variant?: ToastVariant): Toast
  showTitleToast(title: string, text: string, delay?: number, variant?: ToastVariant): Toast
  closeToast(): void
}

export class ToastProvider extends Provider<Toast> implements IToastProvider {
  private _timer: ReturnType<typeof setTimeout> | null = null;

  public constructor(private readonly _closeLabel: string = "Close") {
    super("toast-provider");
  }

  public showToast(text: string, delay = 3000, variant: ToastVariant = "secondary") {
    return this.showTitleToast("", text, delay, variant);
  }

  public showTitleToast(
    title: string,
    text: string,
    delay = 3000,
    variant: ToastVariant = "secondary"
  ) {
    this.closeToast();

    const id = `toast.${generateRandomID()}`;
    const toast = new Toast(this._providerElement, {
      title,
      text,
      variant,
      id,
      closeLabel: this._closeLabel,
      onClose: () => this.closeToast()
    });

    this._registerComponent(id, toast);

    if(delay !== Infinity) {
      this._timer = setTimeout(() => {
        this._removeComponent(id);
        this._timer = null;
      }, delay);
    }

    return toast;
  }

  public closeToast() {
    this._clearComponents();

    if(this._timer !== null) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }

  public override dispose() {
    clearTimeout(this._timer);
    this._timer = null;

    super.dispose();
  }
}
