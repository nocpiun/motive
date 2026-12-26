import { Button, type ButtonOptions, type ComponentLike, type IButton } from "@motive/ui";

import "./status-bar-button.css";

export interface StatusBarButtonOptions extends ButtonOptions {
  title?: string
}

interface IStatusBarButton extends IButton {
  readonly element: HTMLButtonElement
}

export class StatusBarButton extends Button implements IStatusBarButton {
  public constructor(target: ComponentLike, options: StatusBarButtonOptions) {
    super(target, {
      size: "small",
      variant: "ghost",
      ...options
    });

    this._element.classList.add("status-bar-button");
    if(options.title) this._element.title = options.title;
  }
}
