import type { Component } from "./ui";

import { Disposable } from "@motive/core";

export interface Anchor {
  x: number
  y: number
}

const providerHolder = <div className="provider-holder"/> as HTMLDivElement;
document.body.appendChild(providerHolder);

const providerInstances = new WeakMap<object, Provider<Component>>();

/**
 * A provider holds and manages some components of a certain type,
 * which allows the components to be easily accessed and operated.
 *
 * The provider container is invisible. Its components are positioned
 * relative to the page.
 */
export abstract class Provider<C extends Component> extends Disposable {
  protected _providerElement: HTMLDivElement;
  protected readonly _components = new Map<string, C>();

  protected constructor(private _id: string) {
    super();

    this._providerElement = Provider._createProviderElement(this._id);
  }

  private static _createProviderElement(id: string): HTMLDivElement {
    const elem = <div className="provider" id={id} data-provider/> as HTMLDivElement;

    providerHolder.appendChild(elem);
    return elem;
  }

  protected _registerComponent(id: string, component: C): void {
    this._components.set(id, component);
  }

  protected _getComponent(id: string): C {
    const component = this._components.get(id);
    if(!component) throw new Error(`Component not found in the provider ${this._id}. Id: ${id}`);
    return component;
  }

  protected _removeComponent(id: string): void {
    const component = this._getComponent(id);
    component.dispose();

    this._components.delete(id);
  }

  protected _clearComponents(): void {
    this._components.forEach((component) => component.dispose());
    this._components.clear();
  }

  public override dispose() {
    if(this._isDisposed) return;
    super.dispose();
    this._clearComponents();
    this._providerElement.remove();
    if(providerInstances.get(this.constructor) === this) {
      providerInstances.delete(this.constructor);
    }
  }
}

/**
 * Initialize and register the new provider to the provider instances holder globally
 *
 * @param provider The provider to register
 * @returns The instance of the provider
 */
export function registerProvider<P extends Provider<C>, C extends Component>(
  provider: new () => P
): P {
  if(!(provider.prototype instanceof Provider)) {
    throw new Error("Not a valid provider.");
  }

  if(providerInstances.has(provider)) {
    throw new Error("Cannot register the same provider twice.");
  }

  const instance = new provider();
  providerInstances.set(provider, instance);

  return instance;
}
