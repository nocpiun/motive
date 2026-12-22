import type { IDisposable } from "@/common/lifecycle";
import type { Modal } from "./modal";

import { Provider, registerProvider } from "@/ui/provider";
import { Emitter, type Event } from "@/common/event";

// Modals
import { TestModal } from "./test-modal";
import { SettingsModal } from "./settings-modal";
import { ManagerModal } from "./manager-modal";
import { AboutModal } from "./about-modal";
import { ObjectModal } from "./object-modal";
import { ImportModal } from "./import-modal";

export interface IModalProvider extends IDisposable {
	/**
	 * Open a modal by its ID
	 *
	 * @param id Modal ID
	 * @param data Modal data
	 */
	open(id: string, data?: any): void
	/**
	 * Close all modals
	 */
	closeAll(): void
	/**
	 * Get the currently opened modal
	 *
	 * If there is no modal opened, it will return `null`.
	 */
	getCurrentModal(): Modal | null

	onModalOpen: Event<string>
	onModalClose: Event<void>
}

class ModalProvider extends Provider<Modal> implements IModalProvider {
	// events
	private _onModalOpen = new Emitter<string>();
	private _onModalClose = new Emitter();

	private _currentModalId: string | null = null;

	public constructor() {
		super("modal-provider");

		const backdrop = <div className="modal-dialog-backdrop" id="dialog-backdrop" onContextMenu={(e) => e.preventDefault()}/>;
		document.body.appendChild(backdrop);
		this._register({ dispose: () => backdrop.remove() });

		import.meta.env.MODE === "test" && this._registerModal(TestModal);
		this._registerModal(SettingsModal);
		this._registerModal(ManagerModal);
		this._registerModal(AboutModal);
		this._registerModal(ObjectModal);
		this._registerModal(ImportModal);

		this._register(this._onModalOpen);
		this._register(this._onModalClose);
	}

	private _registerModal(modal: new (target: HTMLElement) => Modal<any>): void {
		const instance = new modal(this._providerElement);

		this._registerComponent(instance.id, instance);

		this._register(instance.onClose(() => {
			if(this._currentModalId === instance.id) this._currentModalId = null;
			this._onModalClose.fire();
		}));
	}

	public open(id: string, data?: any) {
		const next = this._getComponent(id);
		const previous = this.getCurrentModal();
		if(previous === next) return;

		// Keep auto-pause active when one dialog replaces another.
		this._currentModalId = id;
		previous?.close();
		next.show(data);
		this._onModalOpen.fire(id);
	}

	public closeAll() {
		this.getCurrentModal()?.close();
	}

	public getCurrentModal() {
		if(!this._currentModalId) return null;

		return this._getComponent(this._currentModalId);
	}

	public override dispose() {
		this.closeAll();
		super.dispose();
	}

	public get onModalOpen() {
		return this._onModalOpen.event;
	}

	public get onModalClose() {
		return this._onModalClose.event;
	}
}

export const modalProvider = registerProvider<ModalProvider, Modal>(ModalProvider);
