import { createElement as createLucide, type IconNode, X } from "lucide";

import { Emitter, type Event, type Listener } from "@motive/core";

import { Component, type ComponentLike, type IComponent, listen } from "../ui";
import { Button, type ButtonOptions } from "../button/button";

import "./modal.css";

export interface ModalOptions {
  id: string
  title: string
  closeLabel?: string
  icon?: IconNode
  width?: number
  height?: number
}

const defaultOptions: ModalOptions = {
  id: "",
  title: "",
  width: 500,
  height: 400
};

export interface IModal<D = unknown> extends IComponent {
  id: string

  /**
   * Display the modal (with the specified data)
   */
  show(data?: D): void
  /**
   * Close the modal
   */
  close(): void

  onShow: Event<D>
  onClose: Event<void>
}

export class Modal<D = unknown> extends Component<HTMLDialogElement, ModalOptions> implements IModal<D> {
  private readonly _onShow = this._register(new Emitter<D>());
  private readonly _onClose = this._register(new Emitter());

  private readonly _backdrop = (
    <div className="modal-dialog-backdrop"/>
  ) as HTMLDivElement;
  protected readonly _container: HTMLDivElement;

  public constructor(target: ComponentLike, options: ModalOptions) {
    super(
      (
        <dialog className="modal-dialog" id={options.id}>
          <header className="modal-dialog-header">
            <div className="modal-dialog-title-container">
              {options.icon && (
                <span className="modal-dialog-icon">
                  {createLucide(options.icon)}
                </span>
              )}
              <span className="modal-dialog-title">{options.title}</span>
            </div>

            <button
              type="button"
              className="modal-dialog-close-button"
              aria-label={options.closeLabel ?? "Close"}
              id={`modal.${options.id}.close`}
            >
              {createLucide(X)}
            </button>
          </header>

          <div className="modal-dialog-body"/>

          <footer className="modal-dialog-footer">
            <div className="footer-left-split"/>
            <div className="footer-right-split"/>
          </footer>
        </dialog>
      ) as HTMLDialogElement,
      target,
      defaultOptions,
      options
    );

    if(this._options.width) this._element.style.width = `${this._options.width}px`;
    if(this._options.height) this._element.style.height = `${this._options.height}px`;

    this._container = this._element.querySelector(".modal-dialog-body");

    this._initListeners();
  }

  private _initListeners() {
    const close = this._element.querySelector(".modal-dialog-close-button");
    this._register(listen(close, "click", () => this.close()));
    this._register(listen(this._backdrop, "click", () => this.close()));
    this._register(listen(this._backdrop, "contextmenu", (event) => {
      event.preventDefault();
    }));

    this._register(listen(this._element, "keydown", (event) => {
      if(event.key !== "Escape" || event.isComposing) return;
      if(document.querySelector(".context-menu")) return;

      event.stopPropagation();
      this.close();
    }));
    this._register(listen(this._element, "close", () => {
      if(!this._element.open) this.close();
    }));
  }

  public get id() {
    return this._options.id;
  }

  public show(data?: D) {
    if(this._element.open) return;
    this._element.classList.add("opened");
    this._element.before(this._backdrop);
    this._element.show();
    this._onShow.fire(data);
  }

  public close() {
    if(!this._element?.classList.contains("opened")) return;
    this._element.classList.remove("opened");
    this._backdrop.remove();
    if(this._element.open) this._element.close();
    this._onClose.fire();
  }

  protected _setTitle(title: string): void {
    this._options.title = title;
    this._element.querySelector(".modal-dialog-title").textContent = title;
  }

  protected _addFooterButton(
    id: string,
    options: ButtonOptions,
    dock: "left" | "right" = "right",
    onClick?: Listener<MouseEvent>
  ) {
    const target = this._element.querySelector(`.footer-${dock}-split`);
    const button = this._register(new Button(target, {
      ...options,
      id: `modal.${this._options.id}.${id}`
    }));

    button.element.classList.add("modal-dialog-button");
    if(onClick) this._register(button.onClick(onClick));
    return button;
  }

  public get onShow() {
    return this._onShow.event;
  }

  public get onClose() {
    return this._onClose.event;
  }

  public override dispose() {
    this.close();

    super.dispose();
  }
}
