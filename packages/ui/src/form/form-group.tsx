import "./form-group.css";

export interface FormGroupOptions {
  title: string
  fields: readonly string[]
}

export function createFormGroup(title: string, items: HTMLElement[]) {
  return (
    <fieldset className="form-group">
      <legend>{title}</legend>
      {items}
    </fieldset>
  ) as HTMLFieldSetElement;
}
