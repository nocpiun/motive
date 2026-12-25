import type { Render } from "@/simulator/render/render";

import { Import } from "lucide";

import {
  type Button,
  type ComponentLike,
  type IModal,
  listen,
  Modal
} from "@motive/ui";
import { Executor, MOTC } from "@/motc";
import { $ } from "@/common/i18n";

const inputLabelText = $("modal.import.label");

interface ImportModalData {
  renderer: Render
}

interface IImportModal extends IModal<ImportModalData> {
  show(data: ImportModalData): void
}

export class ImportModal extends Modal<ImportModalData> implements IImportModal {
  private _renderer: Render | null = null;
  private _pending: File | null = null;
  private _rawMot: string | null = null;

  private readonly _clearButton: Button;
  private readonly _loadButton: Button;
  private readonly _label = (
    <span className="file-input-label">{inputLabelText}</span>
  ) as HTMLSpanElement;
  private readonly _inputElem = (
    <input type="file" accept=".mot"/>
  ) as HTMLInputElement;

  public constructor(target: ComponentLike) {
    super(target, {
      closeLabel: $("common.close"),
      id: "import",
      title: $("modal.import.title"),
      icon: Import
    });

    // Footer Actions

    this._loadButton = this._addFooterButton("load", {
      text: $("modal.import.load"),
      color: "primary",
      icon: Import,
      disabled: true
    }, "right", () => this._loadFile());

    this._clearButton = this._addFooterButton("clear", {
      text: $("modal.import.clear"),
      disabled: true
    }, "right", () => this._clear());

    // File Input

    const label = (
      <label>
        {this._label}
        {this._inputElem}
      </label>
    ) as HTMLLabelElement;
    this._container.appendChild(
      <div className="file-input-container">{label}</div>
    );

    // File Selection

    this._register(listen(this._inputElem, "change", () => {
      if(this._inputElem.files.length) this._importFile(this._inputElem.files[0]);
    }));
    this._register(listen(label, "drop", (e) => {
      e.preventDefault();
      if(e.dataTransfer.files.length) this._importFile(e.dataTransfer.files[0]);
    }));
    this._register(listen(label, "dragover", (e) => e.preventDefault()));

    // Modal Lifecycle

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
    this._clearButton.disabled = false;
    this._loadButton.disabled = false;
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
    this._clearButton.disabled = true;
    this._loadButton.disabled = true;
  }

  private _setLabel(text: string, active = false): void {
    this._label.classList.toggle("active", active);
    this._label.textContent = text;
  }
}
