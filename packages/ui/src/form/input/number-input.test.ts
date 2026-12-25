import { describe, expect, it, vi } from "vitest";

import { Form } from "../form";
import { NumberInput } from "./number-input";

describe("NumberInput", () => {
  it("adjusts decimals with ghost buttons and arrow keys without imposing a step on manual edits", () => {
    const field = new NumberInput(document.body, {
      ariaLabel: "Mass",
      incrementLabel: "Increase",
      decrementLabel: "Decrease",
      defaultValue: .2,
      increment: .1
    });
    const [minus, plus] = field.element.querySelectorAll("button");
    expect(minus.getAttribute("aria-label")).toBe("Decrease Mass");
    expect(plus.getAttribute("aria-label")).toBe("Increase Mass");
    const edited = vi.fn();
    const committed = vi.fn();
    field.onInput(edited);
    field.onDidChange(committed);
    plus.click();
    expect(field.value).toBe(.3);
    expect(field.input.value).toBe("0.3");
    field.input.element.dispatchEvent(new Event("change"));
    const key = new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true });
    field.input.element.dispatchEvent(key);
    expect(key.defaultPrevented).toBe(true);
    expect(edited.mock.calls).toEqual([[.3], [.2]]);
    expect(committed.mock.calls).toEqual(edited.mock.calls);
    field.value = .251;
    expect(field.validate()).toBe(true);
    minus.click();
    expect(field.value).toBe(.151);
    field.reset();
    expect(field.value).toBe(.2);
    expect(committed).toHaveBeenCalledTimes(3);
    field.dispose();
    plus.click();
    expect(edited).toHaveBeenCalledTimes(3);
  });

  it("preserves empty and out-of-range edits and only commits valid values", () => {
    const field = new NumberInput(document.body, { minValue: 0, maxValue: 1, increment: .1 });
    const input = field.input.element;
    const edited = vi.fn();
    const committed = vi.fn();
    field.onInput(edited);
    field.onDidChange(committed);
    expect(field.value).toBeNull();
    for(const value of ["1.2", "", "0.25"]) {
      input.value = value;
      input.dispatchEvent(new Event("input"));
      input.dispatchEvent(new Event("change"));
      expect(input.value).toBe(value);
    }
    expect(edited.mock.calls).toEqual([[1.2], [null], [.25]]);
    expect(committed.mock.calls).toEqual([[.25]]);
    field.value = null;
    field.stepUp();
    expect(field.value).toBe(.1);
    field.dispose();
  });

  it.each([.1, "any"] as const)("keeps controls in sync with limits, state and reset (step=%s)", (step) => {
    const field = new NumberInput(document.body, {
      step,
      increment: .1,
      minValue: 0,
      maxValue: .2,
      defaultValue: 0
    });
    const [minus, plus] = field.element.querySelectorAll("button");
    expect(minus.disabled).toBe(true);
    field.stepDown();
    expect(field.value).toBe(0);
    field.value = .1;
    expect(minus.disabled).toBe(false);
    plus.click();
    expect(plus.disabled).toBe(true);
    field.stepUp();
    expect(field.value).toBe(.2);
    field.readOnly = true;
    expect(minus.disabled).toBe(true);
    field.stepDown();
    expect(field.value).toBe(.2);
    field.disabled = true;
    field.readOnly = false;
    field.reset();
    expect(plus.disabled).toBe(true);
    field.input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
    expect(field.value).toBe(0);
    field.disabled = false;
    expect(plus.disabled).toBe(false);
    expect(minus.disabled).toBe(true);
    field.dispose();
  });

  it("links the native input to Form and rechecks errors without submitting on a step", () => {
    const form = new Form<{ mass: number }>(document.body);
    const submit = vi.fn();
    form.onSubmit(submit);
    form.registerList({
      mass: { name: "Mass", unit: "kg", controlOptions: { type: "number", minValue: 0, step: .1 } }
    }, { mass: .1 });
    const input = form.element.querySelector("input");
    const plus = form.element.querySelectorAll("button")[1];
    expect(form.element.querySelector("label").control).toBe(input);
    form.setValues({ mass: .15 });
    expect(form.submit()).toBeNull();
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    plus.click();
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(form.readValues()).toStrictEqual({ mass: .2 });
    expect(form.dirty).toBe(true);
    expect(submit).not.toHaveBeenCalled();
    form.reset();
    expect(form.submit()).toStrictEqual({ mass: .1 });
    form.dispose();
  });

  it("stops at the last valid step and ignores changes to decimal formatting", () => {
    const field = new NumberInput(document.body, { step: .3, defaultValue: .6, minValue: 0, maxValue: 1 });
    const changed = vi.fn();
    field.onDidChange(changed);
    field.input.element.value = "0.60";
    field.input.element.dispatchEvent(new Event("change"));
    expect(changed).not.toHaveBeenCalled();
    const plus = field.element.querySelectorAll("button")[1];
    plus.focus();
    plus.click();
    expect(plus.disabled).toBe(true);
    expect(document.activeElement).toBe(field.input.element);
    field.stepUp();
    expect(field.value).toBe(.9);
    expect(changed.mock.calls).toEqual([[.9]]);
    field.dispose();
  });
});
