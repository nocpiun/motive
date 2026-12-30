import {
  describe,
  expect,
  expectTypeOf,
  it,
  vi
} from "vitest";

import { Form, type FormField, type FormFields } from "./form";

it("only reports user changes from the current set of controls", () => {
  const form = new Form<{ enabled: boolean }>(document.body);
  const changed = vi.fn();
  const fields = { enabled: { name: "Enabled", type: "toggle" } } as const;
  form.onDidChange(changed);

  try {
    form.registerList(fields, { enabled: false });
    const toggle = form.element.querySelector("button");
    form.setValues({ enabled: true });
    form.reset();
    expect(changed).not.toHaveBeenCalled();

    toggle.click();
    expect(changed).toHaveBeenCalledExactlyOnceWith({
      key: "enabled",
      value: true
    });

    form.registerList(fields, { enabled: true });
    toggle.click();
    expect(changed).toHaveBeenCalledTimes(1);
    form.element.querySelector("button").click();
    expect(changed).toHaveBeenLastCalledWith({ key: "enabled", value: false });
  } finally {
    form.dispose();
  }
});

describe("form-component-tests", () => {
  const values = {
    defaultTest: "Test Value 1",
    inputTest: "Test Value 2",
    switcherTest: true,
    selectTest: "s2"
  };
  const fields: FormFields<typeof values> = {
    defaultTest: { // default: input
      name: "Input Test 1",
    },
    inputTest: {
      name: "Input Test 2",
      controlOptions: {
        placeholder: "Test Placeholder"
      }
    },
    switcherTest: {
      name: "Switcher Test",
      type: "switcher",
      controlOptions: {
        text: "Switcher"
      }
    },
    selectTest: {
      name: "Select Test",
      type: "select",
      controlOptions: {
        selections: [
          {
            value: "s1",
            text: "Selection 1"
          },
          {
            value: "s2",
            text: "Selection 2"
          },
        ]
      }
    }
  };

  const form = new Form<typeof values>(document.body);

  it("form-properties", () => {
    expect(Array.from(form.element.classList)).toStrictEqual(["form"]);
  });

  it("form-register-settings-list", () => {
    form.registerList(fields, values);

    expect(form.element.childNodes.length).toBe(4);
  });

  it("form-controls-properties", () => {
    const defaultTest = form.element.querySelector('[data-field="defaultTest"] input');
    const inputTest = form.element.querySelector<HTMLInputElement>('[data-field="inputTest"] input');
    const switcherTest = form.element.querySelector('[data-field="switcherTest"] button');
    const selectTest = form.element.querySelector('[data-field="selectTest"] .select');

    expect(defaultTest.tagName).toBe("INPUT");

    expect(inputTest.tagName).toBe("INPUT");
    expect(inputTest.value).toBe("Test Value 2");
    expect(inputTest.placeholder).toBe("Test Placeholder");

    expect(switcherTest.tagName).toBe("BUTTON");
    expect(switcherTest.querySelector("span").textContent).toBe("Switcher");

    expect(selectTest.tagName).toBe("DIV");
    expect(Array.from(selectTest.classList)).toStrictEqual(["select"]);
    expect(selectTest.querySelector(".select-list").childNodes.length).toBe(2);
  });

  it("form-submit", () => {
    let counter = 0;

    form.onSubmit(() => {
      counter++;
    });

    expect(form.submit()).toStrictEqual(values);
    expect(counter).toBe(1);
  });

  it("form-unregister-settings-list", () => {
    form.unregisterList();

    expect(form.element.hasChildNodes()).toBeFalsy();
  });

  it("form-dispose", () => {
    form.dispose();

    expect(form.element).toBeNull();
  });
});

it("groups fields once in the requested order without altering submitted data", () => {
  const form = new Form(document.body, {
    groups: [
      { title: "Environment", fields: ["gravity", "walls", "gravity"] },
      { title: "Empty", fields: ["missing", "walls"] },
      { title: "Display", fields: ["fps"] }
    ]
  });
  const fields = {
    name: { name: "Name" },
    walls: { name: "Walls", type: "toggle" },
    fps: { name: "FPS", type: "toggle" },
    gravity: { name: "Gravity", symbol: "g", unit: "m/s²", controlOptions: { type: "number" } }
  } satisfies FormFields;
  const values = { name: "A", walls: true, fps: false, gravity: 9.8 };
  form.registerList(fields, values);
  const root = form.element;
  expect(root.dataset.layout).toBe("auto");
  expect(Array.from(root.querySelectorAll("legend"), (label) => label.textContent)).toEqual(["Environment", "Display"]);
  expect(Array.from(root.querySelectorAll<HTMLElement>("[data-field]"), (row) => row.dataset.field))
    .toEqual(["gravity", "walls", "fps", "name"]);
  expect(root.lastElementChild.getAttribute("data-field")).toBe("name");
  expect(root.querySelector(".form-item-symbol").textContent).toBe("g");
  expect(root.querySelector(".form-item-unit").textContent).toBe("m/s²");
  expect(form.submit()).toStrictEqual(values);

  form.registerList({ name: fields.name }, { name: "B" });
  expect(root.querySelector("fieldset")).toBeNull();
  expect(form.readValues()).toStrictEqual({ name: "B" });
  form.dispose();
});

it("associates labels, descriptions and units with the right control in each form", () => {
  const fields = {
    mass: { name: "Mass", description: "Positive only", unit: "kg", controlOptions: { type: "number" } },
    choice: { name: "Choice", type: "select", controlOptions: { selections: [{ value: "a", text: "A" }] } },
    fixed: { name: "Fixed", type: "toggle" }
  } satisfies FormFields;
  const first = new Form(document.body, { layout: "horizontal" });
  const second = new Form(document.body, { layout: "vertical" });
  first.registerList(fields, { mass: 1, choice: "a", fixed: false });
  second.registerList(fields, { mass: 2, choice: "a", fixed: false });
  expect(first.element.dataset.layout).toBe("horizontal");
  expect(second.element.dataset.layout).toBe("vertical");

  const [mass, choice, fixed] = second.element.querySelectorAll("label");
  const input = second.element.querySelector("input");
  expect(mass.control).toBe(input);
  expect(choice.control).toBe(second.element.querySelector(".select-button"));
  const descriptions = input.getAttribute("aria-describedby").split(" ");
  expect(descriptions.map((id) => document.getElementById(id).textContent)).toEqual(["Positive only", "kg"]);
  expect(input.closest(".form-item-control").nextElementSibling).toBe(document.getElementById(descriptions[0]));
  fixed.click();
  expect(first.readValues().fixed).toBe(false);
  expect(second.readValues().fixed).toBe(true);
  expect(first.readValues().mass).toBe(1);
  expect(second.readValues().mass).toBe(2);
  first.dispose();
  second.dispose();
});

it("checks that control options and values match the field type", () => {
  interface MassValues {
    mass: number
  }
  expectTypeOf<{ name: string, type: "toggle" }>().not.toExtend<FormField<string>>();
  type MissingSelections = { name: string, type: "select", controlOptions: { maxLength: number } };
  expectTypeOf<MissingSelections>().not.toExtend<FormField>();
  expectTypeOf<{ name: string, controlOptions: { type: "number" } }>().not.toExtend<FormField<string>>();
  expectTypeOf<{ name: string }>().not.toExtend<FormField<number>>();
  expectTypeOf<{ mass: FormField<string> }>().not.toExtend<FormFields<MassValues>>();
  expectTypeOf<Form<MassValues>["submit"]>().returns.toEqualTypeOf<MassValues | null>();
});

it("tracks edits against registration and keeps submitted snapshots independent", () => {
  const initial = { name: "A", mass: 1, fixed: false, visible: true };
  const form = new Form<typeof initial>(document.body);
  const submitted = vi.fn();
  form.onSubmit(submitted);
  const fields: FormFields<typeof initial> = {
    name: { name: "Name" },
    mass: { name: "Mass", controlOptions: { type: "number" } },
    fixed: { name: "Fixed", type: "toggle" },
    visible: { name: "Visible", type: "switcher", controlOptions: { text: "Visible" } }
  };
  const values = { ...initial };
  form.registerList(fields, values);
  values.mass = 10;
  const input = form.element.querySelector("input");
  expect(form.dirty).toBe(false);
  input.value = "B";
  expect(form.dirty).toBe(true);
  form.setValues({ mass: 2.5, fixed: true, visible: false });
  expect(form.getValues()).toEqual({ name: "B", mass: 2.5, fixed: true, visible: false });
  const draft = form.readValues();
  expect(submitted).not.toHaveBeenCalled();
  form.setValues({ mass: 3 });
  const saved = form.submit();
  expect(saved.mass).toBe(3);
  expect(draft.mass).toBe(2.5);
  expectTypeOf(saved).toEqualTypeOf<typeof initial>();
  expect(values.mass).toBe(10);
  expect(submitted).toHaveBeenCalledWith({ name: "B", mass: 3, fixed: true, visible: false });
  draft.mass = 99;
  expect(form.readValues().mass).toBe(3);
  expect(submitted).toHaveBeenCalledTimes(1);
  form.reset();
  expect(form.element.querySelector("input")).toBe(input);
  expect(form.readValues()).toEqual(initial);
  expect(form.dirty).toBe(false);
  expect(saved.mass).toBe(3);
  expect(submitted).toHaveBeenCalledTimes(1);
  form.unregisterList();
  expect(form.dirty).toBe(false);
  expect(form.submit()).toBeNull();
  form.dispose();
});

it("reports every error in visual order and restores accessible descriptions on correction", () => {
  const form = new Form(document.body, {
    groups: [{ title: "Properties", fields: ["mass", "name"] }],
    messages: { required: "Missing" }
  });
  const submitted = vi.fn();
  form.onSubmit(submitted);
  form.registerList({
    name: { name: "Name", required: true },
    mass: {
      name: "Mass",
      description: "Positive",
      unit: "kg",
      controlOptions: { type: "number" },
      validator: (mass: number) => mass > 0 ? null : "Too light"
    }
  }, { name: "", mass: 0 });
  const [mass, name] = form.element.querySelectorAll("input");
  const original = mass.getAttribute("aria-describedby");
  expect(form.element.noValidate).toBe(true);
  expect(form.element.querySelector("[aria-invalid]")).toBeNull();
  expect(form.submit()).toBeNull();
  expect(submitted).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(mass);
  expect(form.element.querySelectorAll('[aria-invalid="true"]')).toHaveLength(2);
  const ids = mass.getAttribute("aria-describedby").split(" ");
  expect(ids.map((id) => document.getElementById(id).textContent)).toEqual(["Positive", "kg", "Too light"]);
  mass.value = "0.5";
  mass.dispatchEvent(new Event("input"));
  expect(mass.hasAttribute("aria-invalid")).toBe(false);
  expect(mass.getAttribute("aria-describedby")).toBe(original);
  expect(form.validate()).toBe(false);
  expect(document.activeElement).toBe(name);
  form.setValues({ name: "B" });
  expect(form.element.querySelector("[aria-invalid]")).toBeNull();
  form.element.requestSubmit();
  expect(submitted).toHaveBeenCalledTimes(1);
  expect(submitted).toHaveBeenCalledWith({ name: "B", mass: 0.5 });
  form.dispose();
});

it("keeps invalid numbers editable and checks native range and step constraints", () => {
  const form = new Form(document.body, {
    messages: { required: "Missing", min: (n) => `Min ${n}`, max: (n) => `Max ${n}`, step: (n) => `Step ${n}` }
  });
  form.registerList({
    value: { name: "Value", controlOptions: { type: "number", minValue: 0, maxValue: 1, step: 0.1 } }
  }, { value: 0 });
  const input = form.element.querySelector("input");
  for(const [text, error] of [["", "Missing"], ["-1", "Min 0"], ["2", "Max 1"], ["0.12", "Step 0.1"]]) {
    input.value = text;
    expect(form.getValues().value).toBe(text === "" ? null : Number(text));
    expect(form.readValues()).toBeNull();
    expect(form.element.querySelector("[role=alert]").textContent).toBe(error);
    expect(input.value).toBe(text);
  }
  form.reset();
  expect(input.hasAttribute("aria-invalid")).toBe(false);
  expect(form.submit().value).toBe(0);
  form.dispose();
});

it("validates a required select and toggle while ignoring disabled and read-only fields", () => {
  const form = new Form(document.body);
  form.registerList({
    choice: {
      name: "Choice",
      type: "select",
      required: true,
      controlOptions: { placeholder: "Choose", selections: [{ value: "x", text: "X" }] }
    },
    fixed: { name: "Fixed", type: "toggle", required: true },
    disabled: { name: "Disabled", required: true, controlOptions: { disabled: true } },
    locked: { name: "Locked", required: true, controlOptions: { readOnly: true } }
  }, { choice: null, fixed: false, disabled: "", locked: "" });
  const trigger = form.element.querySelector<HTMLButtonElement>(".select-button");
  expect(form.validate()).toBe(false);
  expect(document.activeElement).toBe(trigger);
  expect(trigger.getAttribute("aria-required")).toBe("true");
  expect(form.element.querySelectorAll("[aria-invalid]")).toHaveLength(2);
  trigger.click();
  form.element.querySelector<HTMLButtonElement>('[role="option"]').click();
  form.element.querySelector<HTMLButtonElement>(".toggle").click();
  expect(form.element.querySelector("[aria-invalid]")).toBeNull();
  expect(form.validate()).toBe(true);
  form.setValues({ disabled: "edited" });
  expect(form.getValues().disabled).toBe("edited");
  expect(form.submit()).toStrictEqual({ choice: "x", fixed: true, disabled: "", locked: "" });
  form.reset();
  expect(form.getValues().choice).toBeNull();
  expect(form.dirty).toBe(false);
  form.dispose();
});

it("releases validation listeners when replacing a field", () => {
  const form = new Form(document.body);
  const validator = vi.fn(() => "Invalid");
  form.registerList({ name: { name: "Name", validator } }, { name: "" });
  const original = form.element.querySelector("input");
  expect(form.validate()).toBe(false);

  form.registerList({ name: { name: "New name" } }, { name: "B" });
  original.value = "A";
  original.dispatchEvent(new Event("input"));

  expect(validator).toHaveBeenCalledTimes(1);
  expect(form.getValues()).toEqual({ name: "B" });
  form.dispose();
});

it("waits for composition to finish before validating an input", () => {
  const form = new Form(document.body);
  const validator = vi.fn(() => null);
  form.registerList({ name: { name: "Name", validator } }, { name: "" });
  const input = form.element.querySelector("input");
  input.dispatchEvent(new Event("compositionstart"));
  input.value = "zhong";
  expect(form.submit()).toBeNull();
  expect(validator).not.toHaveBeenCalled();
  input.value = "中";
  input.dispatchEvent(new Event("compositionend"));
  expect(form.submit().name).toBe("中");
  form.dispose();
});
