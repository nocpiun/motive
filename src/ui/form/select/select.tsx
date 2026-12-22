import { ChevronDown, createElement as createLucide } from "lucide";

import { type ComponentLike, listen } from "@/ui/ui";
import { FormControl, type IFormControl, type FormControlOptions } from "@/ui/form/control";

import "./select.css";

export interface Selection {
	value: string
	text: string
}

export interface SelectOptions extends FormControlOptions {
	selections: Selection[]
	placeholder?: string
	defaultValue?: string
	width?: number
	height?: number
}

const defaultOptions: SelectOptions = {
	selections: [],
	placeholder: "",
	width: 200,
};

export interface ISelect extends IFormControl<string | null> {
	selections: Selection[]

	/**
	 * Select a selection
	 */
	select(value: string | null): void
	openList(): void
	closeList(): void
	/**
	 * Restore the initial selection
	 */
	reset(): void
}

export class Select extends FormControl<string | null, SelectOptions, HTMLDivElement> implements ISelect {
	public readonly selections: Selection[];
	private _value: string | null = null;
	private _isOpened: boolean = false;

	private _selectButton: HTMLButtonElement;
	private _selectButtonLabel: HTMLSpanElement;
	private _selectListElem: HTMLDivElement;

	public constructor(target: ComponentLike, _options: SelectOptions) {
		if(!_options.selections.length) throw new Error("Cannot create an empty select component.");
		super(
			(
				<div className="select">
					<button type="button" className="select-button">
						<span className="select-button-label"></span>
						<div className="icon-wrapper">
							{createLucide(ChevronDown)}
						</div>
					</button>

					<div className="select-list">
						{
							_options.selections.map(({ value, text }, index) => (
								<div className="select-list-item" data-value={value} key={index}>
									<button type="button">{text}</button>
								</div>
							))
						}
					</div>
				</div>
			) as HTMLDivElement,
			target,
			defaultOptions,
			_options
		);

		this._selectButton = this._element.querySelector(".select-button");
		this._selectButtonLabel = this._selectButton.querySelector(".select-button-label");
		this._selectListElem = this._element.querySelector(".select-list");

		this.selections = this._options.selections.map((selection) => ({ ...selection }));
		this._selectButton.setAttribute("aria-expanded", "false");
		this.reset();
		this.disabled = this._options.disabled;
		this.readOnly = this._options.readOnly;
		if(this._options.width) this._element.style.width = this._selectButton.style.width = `${this._options.width}px`;
		if(this._options.height) this._element.style.height = this._selectButton.style.height = `${this._options.height}px`;

		this._register(listen(this._selectListElem, "click", (e) => {
			const option = (e.target as Element).closest<HTMLElement>("[data-value]");
			if(!option || !this._isOpened) return;
			this.closeList();
			this.focus();
			this.select(option.dataset.value);
		}));
		this._register(listen(this._selectButton, "click", () => {
			if(this._isOpened) this.closeList();
			else this.openList();
		}));
		this._register(listen(document.body, "mousedown", (e) => {
			if(!this._element.contains(e.target as Node)) this.closeList();
		}));
		this._register(listen(window, "blur", () => this.closeList()));
		this._register(listen(this._element, "keydown", (e) => {
			if(e.key !== "Escape" || !this._isOpened) return;
			e.stopPropagation();
			this.closeList();
			this.focus();
		}));
	}

	public set value(value: string | null) {
		const selected = value === null ? null : this._getSelection(value);
		this._value = value;
		this._selectButtonLabel.textContent = selected?.text ?? this._options.placeholder;
	}

	public get value() {
		return this._value;
	}

	public set disabled(disabled: boolean) {
		if(disabled) this.closeList();
		this._element.classList.toggle("select-disabled", disabled);
		this._selectButton.disabled = disabled;
		this._selectButton.setAttribute("aria-disabled", String(this.readOnly || disabled));
	}

	public get disabled() {
		return this._selectButton.disabled;
	}

	public set readOnly(readOnly: boolean) {
		if(readOnly) this.closeList();
		this._options.readOnly = readOnly;
		this._selectButton.setAttribute("aria-disabled", String(readOnly || this.disabled));
	}

	public get readOnly() {
		return this._options.readOnly;
	}

	public override focus() {
		this._selectButton.focus();
	}

	private _getSelection(value: string): Selection {
		for(const selection of this.selections) {
			if(selection.value === value) return selection;
		}
		throw new Error("Cannot find the selection \""+ value +"\".");
	}

	public select(value: string | null) {
		if(this.disabled || this.readOnly) return;
		const previous = this.value;
		if(value === null) this.value = this._options.placeholder ? null : this._options.defaultValue ?? this.selections[0].value;
		else this.value = value;
		if(this.value !== previous) this._onDidChange.fire(this.value);
	}

	public openList() {
		if(this._isOpened || this.disabled || this.readOnly) return;
		this._isOpened = true;

		this._element.classList.add("opened");
		this._selectButton.setAttribute("aria-expanded", "true");
		this._selectListElem.style.top = "100%";
	}

	public closeList() {
		if(!this._isOpened) return;
		this._isOpened = false;

		this._element.classList.remove("opened");
		this._selectButton.setAttribute("aria-expanded", "false");
	}

	public reset() {
		this.value = this._options.defaultValue ?? (this._options.placeholder ? null : this.selections[0].value);
	}
}
