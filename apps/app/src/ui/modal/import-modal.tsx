import type { Render } from "@/simulator/render/render";
import { type Button, type ComponentLike, listen, Modal } from "@motive/ui";

import { Import } from "lucide";

import { Executor, MOTC } from "@/motc";
import { $ } from "@/common/i18n";

const inputLabelText = $("modal.import.label");

interface ImportModalData {
  renderer: Render
}

export class ImportModal extends Modal<ImportModalData> {
  private _renderer: Render | null = null;
  private _pending: File | null = null;
  private _rawMot: string | null = null;

  private _clearButton: Button;
  private _loadButton: Button;
  private _inputLabel: HTMLLabelElement;
  private _inputElem: HTMLInputElement;

  public constructor(target: ComponentLike) {
    super(target, { closeLabel: $("common.close"), id: "import", title: $("modal.import.title"), icon: Import });

    this._loadButton = this._addFooterButton("load", { text: $("modal.import.load"), color: "primary", icon: Import, disabled: true }, "right", () => this._loadFile());
    this._clearButton = this._addFooterButton("clear", { text: $("modal.import.clear"), disabled: true }, "right", () => this._clear());

    // UI

    const inputContainer = this._container.appendChild(<div className="file-input-container"/>);
    this._inputLabel = inputContainer.appendChild(
      <label>
        <span className="file-input-label">{inputLabelText}</span>
      </label> as HTMLLabelElement
    );
    this._inputElem = this._inputLabel.appendChild(<input type="file" accept=".mot"/> as HTMLInputElement);

    this._register(listen(this._inputElem, "change", () => {
      if(this._inputElem.files.length) this._importFile(this._inputElem.files[0]);
    }));
    this._register(listen(this._inputLabel, "drop", (e) => {
      e.preventDefault();
      if(e.dataTransfer.files.length) this._importFile(e.dataTransfer.files[0]);
    }));
    this._register(listen(this._inputLabel, "dragover", (e) => e.preventDefault()));

    this._register(this.onShow(({ renderer }) => {
      this._renderer = renderer;
    }));

    this._register(this.onClose(() => {
      this._renderer = null;
      this._clear();
    }));
  }

  private async _importFile(motFile: File): Promise<void> {
    this._pending = motFile;
    const text = await motFile.text();
    if(this._pending !== motFile || this._isDisposed) return;
    this._pending = null;
    this._rawMot = text;
    this._setLabel(motFile.name, true);
    this._clearButton.disabled = this._loadButton.disabled = false;
  }

  private _loadFile(): void {
    if(!this._renderer) throw new Error("No renderer is provided.");
    if(!this._rawMot) throw new Error("No mot file to load.");

    const parsed = MOTC.parse(this._rawMot);
    const executor = new Executor(this._renderer);
    executor.execute(parsed);
  }

  private _clear(): void {
    this._pending = null;
    this._rawMot = null;
    this._inputElem.value = "";
    this._setLabel(inputLabelText);
    this._clearButton.disabled = this._loadButton.disabled = true;
  }

  private _setLabel(text: string, active: boolean = false): void {
    const elem = this._inputLabel.getElementsByClassName("file-input-label")[0] as HTMLSpanElement;

    if(active && !elem.classList.contains("active")) {
      elem.classList.add("active");
    } else if(!active) {
      elem.classList.remove("active");
    }

    elem.textContent = text;
  }
}
