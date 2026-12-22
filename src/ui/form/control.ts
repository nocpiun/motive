import { Emitter, type Event } from "@/common/event";
import { Component, type ComponentLike, type IComponent } from "@/ui/ui";

import "./control.css";

export interface FormControlOptions {
	disabled?: boolean
	readOnly?: boolean
	id?: string
}

const controlDefaultOptions: FormControlOptions = {
	disabled: false,
	readOnly: false
};

export interface IFormControl<V> extends IComponent {
	/** Assignment and reset are silent. onDidChange reports user commits. */
	value: V
	disabled: boolean
	readOnly: boolean
	id?: string

	focus(): void
	validate(): boolean
	reset(): void

	onDidChange: Event<V>
}

export abstract class FormControl<V, O, E extends HTMLElement = HTMLElement> extends Component<E, FormControlOptions & O> implements IFormControl<V> {
	// events
	protected _onDidChange = new Emitter<V>();

	public abstract value: V;
	public abstract disabled: boolean;
	public abstract readOnly: boolean;

	protected constructor(element: E, target: ComponentLike, defaultOptions: O, _options: FormControlOptions & O) {
		super(element, target, { ...controlDefaultOptions, ...defaultOptions }, _options);

		if(this._options.id) this._element.id = this._options.id;

		this._register(this._onDidChange);
	}

	public get id() {
		return this._options.id;
	}

	public focus() {
		this._element.focus();
	}

	public validate() {
		return true;
	}

	public abstract reset(): void;

	public get onDidChange() {
		return this._onDidChange.event;
	}
}
