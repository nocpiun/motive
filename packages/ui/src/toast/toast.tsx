import { createElement as createLucide, X } from "lucide";

import { Component, type ComponentLike, type IComponent, listen } from "../ui";

import "./toast.css";

export type ToastVariant = "secondary" | "success" | "danger";

export interface ToastOptions {
  id?: string
  title?: string
  text: string
  variant?: ToastVariant
  closeLabel?: string
  onClose?: () => void
}

const defaultOptions: ToastOptions = {
  title: "",
  text: "",
  variant: "secondary"
};

export interface IToast extends IComponent {
  text: string
  title?: string
  variant: ToastVariant
  id?: string
}

export class Toast extends Component<HTMLDivElement, ToastOptions> implements IToast {
  public constructor(target: ComponentLike, _options: ToastOptions) {
    super(
      (
        <div className="toast">
          <div className="toast-close">
            <button type="button" aria-label={_options.closeLabel ?? "Close"}>
              {createLucide(X)}
            </button>
          </div>
          <div className="toast-main">
            {_options.title && <span className="toast-title">{_options.title}</span>}
            <span className="toast-text">{_options.text}</span>
          </div>
        </div>
      ) as HTMLDivElement,
      target,
      defaultOptions,
      _options
    );

    this._element.classList.add(`toast-${this.variant}`);
    if(this._options.id) this._element.id = this._options.id;

    const close = this._element.querySelector("button");
    const onClose = this._options.onClose ?? (() => this.dispose());
    this._register(listen(close, "click", onClose));

    // Appearing animation
    const show = setTimeout(() => {
      this._element.style.transform = "translateY(0)";
    }, 50);
    this._register({ dispose: () => clearTimeout(show) });
  }

  public get variant() {
    return this._options.variant;
  }

  public set variant(variant: ToastVariant) {
    this._element.classList.replace(`toast-${this.variant}`, `toast-${variant}`);
    this._options.variant = variant;
  }

  public get text() {
    return this._options.text;
  }

  public get title() {
    return this._options.title;
  }

  public get id() {
    return this._options.id;
  }
}
