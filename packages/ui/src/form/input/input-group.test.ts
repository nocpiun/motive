import { Search, X } from "lucide";
import {
  describe,
  expect,
  expectTypeOf,
  it,
  vi
} from "vitest";

import { InputGroup, type InputGroupButtonOptions } from "./input-group";

describe("InputGroup", () => {
  it("places decorations and ghost actions around a single labelled input", () => {
    const group = new InputGroup(document.body, { id: "find", size: "large", width: 280, ariaLabel: "Search" });
    group.addIcon(Search);
    group.addButton({ icon: X, ariaLabel: "Clear" });
    group.addButton({ text: "Find" }, undefined, "start");
    group.addIcon(Search, "end");
    const [left, find, input, clear, right] = group.element.children;
    expect(input).toBe(group.input.element);
    expect(input.id).toBe("find");
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(group.element.style.width).toBe("280px");
    expect(input.hasAttribute("style")).toBe(false);
    for(const icon of [left, right]) {
      expect(icon.getAttribute("aria-hidden")).toBe("true");
      expect(icon.querySelector("svg")).not.toBeNull();
    }
    expectTypeOf<InputGroupButtonOptions["variant"]>().toEqualTypeOf<"ghost" | undefined>();
    for(const button of [find, clear]) {
      expect(button.matches("button.button-ghost.button-large[type=button]")).toBe(true);
    }
    group.dispose();
  });

  it("keeps input focus and releases its buttons and listeners on disposal", () => {
    const group = new InputGroup(document.body, { defaultValue: "A" });
    const clear = vi.fn(() => { group.input.value = ""; });
    const button = group.addButton({ icon: X, ariaLabel: "Clear" }, clear).element;
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    button.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(group.input.element);
    button.click();
    expect(group.input.value).toBe("");
    group.reset();
    expect(group.input.value).toBe("A");
    group.dispose();
    button.click();
    expect(clear).toHaveBeenCalledOnce();
    expect(group.input.element).toBeNull();
    expect(button.isConnected).toBe(false);
  });

  it("locks all actions and restores independently disabled buttons", () => {
    const group = new InputGroup(document.body, { disabled: true });
    const click = vi.fn();
    const action = group.addButton({ text: "Find" }, click);
    const locked = group.addButton({ text: "Reset", disabled: true });
    expect(action.disabled).toBe(true);
    group.readOnly = true;
    group.disabled = false;
    action.element.click();
    expect(click).not.toHaveBeenCalled();
    expect(group.input.readOnly).toBe(true);
    group.readOnly = false;
    action.element.click();
    expect(click).toHaveBeenCalledOnce();
    expect(locked.disabled).toBe(true);
    group.dispose();
  });
});
