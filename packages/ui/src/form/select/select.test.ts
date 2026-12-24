import { describe, expect, it, vi } from "vitest";

import { Select, type Selection } from "./select";

describe("select-component-tests", () => {
  const selections: Selection[] = [
    {
      value: "s1",
      text: "Selection 1"
    },
    {
      value: "s2",
      text: "Selection 2"
    },
    {
      value: "s3",
      text: "Selection 3"
    },
    {
      value: "s4",
      text: "Selection 4"
    },
  ];

  const select = new Select(document.body, { selections });
  const selectWithPlaceholder = new Select(document.body, { selections, placeholder: "Test2" });
  const selectWithDefaultValue = new Select(document.body, { selections, defaultValue: "s3" });
  const selectWithPlaceholderAndDefaultValue = new Select(document.body, { selections, placeholder: "Test4", defaultValue: "s4" });
  const disabledSelect = new Select(document.body, { selections, disabled: true });

  it("select-properties", () => {
    expect(Array.from(select.element.classList)).toStrictEqual(["select"]);
    expect(select.disabled).toBeFalsy();
    expect(select.value).toBe("s1");
    expect(select.element.querySelector(".select-button-label").textContent).toBe("Selection 1");

    expect(selectWithPlaceholder.value).toBeNull();
    expect(selectWithPlaceholder.element.querySelector(".select-button-label").textContent).toBe("Test2");

    expect(selectWithDefaultValue.value).toBe("s3");
    expect(selectWithDefaultValue.element.querySelector(".select-button-label").textContent).toBe("Selection 3");

    expect(selectWithPlaceholderAndDefaultValue.value).toBe("s4");
    expect(selectWithPlaceholderAndDefaultValue.element.querySelector(".select-button-label").textContent).toBe("Selection 4");

    expect(disabledSelect.element.classList.contains("select-disabled")).toBeTruthy();
    expect(disabledSelect.disabled).toBeTruthy();
  });

  it("select-open", () => {
    const button: HTMLButtonElement = select.element.querySelector(".select-button");

    button.click();

    expect(select.element.classList.contains("opened")).toBeTruthy();
  });

  it("select-set-value", () => {
    select.select("s2");

    expect(select.value).toBe("s2");
    expect(select.element.querySelector(".select-button-label").textContent).toBe("Selection 2");
  });

  it("select-close", () => {
    select.closeList();

    expect(select.element.classList.contains("opened")).toBeFalsy();
  });

  it("select-set-null", () => {
    select.select(null);
    expect(select.value).toBe("s1");

    selectWithPlaceholder.select(null);
    expect(selectWithPlaceholder.value).toBeNull();
    expect(selectWithPlaceholder.element.querySelector(".select-button-label").textContent).toBe("Test2");

    selectWithDefaultValue.select(null);
    expect(selectWithDefaultValue.value).toBe("s3");

    selectWithPlaceholderAndDefaultValue.select(null);
    expect(selectWithPlaceholderAndDefaultValue.value).toBeNull();
    expect(selectWithPlaceholderAndDefaultValue.element.querySelector(".select-button-label").textContent).toBe("Test4");
  });

  it("select-dispose", () => {
    select.dispose();
    selectWithPlaceholder.dispose();
    selectWithDefaultValue.dispose();
    selectWithPlaceholderAndDefaultValue.dispose();
    disabledSelect.dispose();

    expect(select.element).toBeNull();
    expect(selectWithPlaceholder.element).toBeNull();
    expect(selectWithDefaultValue.element).toBeNull();
    expect(selectWithPlaceholderAndDefaultValue.element).toBeNull();
    expect(disabledSelect.element).toBeNull();
  });
});

describe("select interaction", () => {
  const selections = [
    { value: "a", text: "A" }, { value: "b", text: "B" }, { value: "c", text: "C" }
  ];

  function press(trigger: HTMLElement, key: string) {
    const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key });
    trigger.dispatchEvent(event);
    return event.defaultPrevented;
  }

  it("keeps focus on the trigger and commits only the confirmed option", () => {
    const select = new Select(document.body, { selections, defaultValue: "b", ariaLabel: "Choice", size: "large" });
    const trigger = select.element.querySelector<HTMLButtonElement>('[role="combobox"]');
    const items = select.element.querySelectorAll<HTMLElement>('[role="option"]');
    const changed = vi.fn();
    select.onDidChange(changed);
    expect(select.element.dataset.size).toBe("large");
    expect(trigger.getAttribute("aria-label")).toBe("Choice");
    expect(trigger.getAttribute("aria-controls")).toBe(select.element.querySelector('[role="listbox"]').id);
    expect(Array.from(items, (item) => item.tabIndex)).toEqual([-1, -1, -1]);
    expect(press(trigger, "ArrowDown")).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-activedescendant")).toBe(items[1].id);
    press(trigger, "End");
    expect(trigger.getAttribute("aria-activedescendant")).toBe(items[2].id);
    expect(select.value).toBe("b");
    expect(press(trigger, "Escape")).toBe(true);
    expect(trigger.hasAttribute("aria-activedescendant")).toBe(false);
    expect(press(trigger, "Escape")).toBe(false);
    expect(changed).not.toHaveBeenCalled();

    press(trigger, " ");
    press(trigger, "Home");
    press(trigger, "ArrowUp");
    expect(press(trigger, "Enter")).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(items[0].getAttribute("aria-selected")).toBe("true");
    expect(items[1].getAttribute("aria-selected")).toBe("false");
    expect(changed.mock.calls).toEqual([["a"]]);
    select.dispose();
  });

  it("dismisses drafts on Tab, blur, readonly and disabled without stealing focus", () => {
    const select = new Select(document.body, { selections, placeholder: "Choose" });
    const trigger = select.element.querySelector("button");
    const changed = vi.fn();
    select.onDidChange(changed);
    press(trigger, "ArrowUp");
    expect(trigger.getAttribute("aria-activedescendant")).toBe(select.element.querySelector('[data-value="c"] button').id);
    expect(press(trigger, "Tab")).toBe(false);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    select.openList();
    trigger.blur();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    for(const state of ["readOnly", "disabled"] as const) {
      select.openList();
      select[state] = true;
      trigger.click();
      press(trigger, "ArrowDown");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      select[state] = false;
    }
    expect(changed).not.toHaveBeenCalled();
    expect(select.value).toBeNull();
    select.dispose();
  });

  it("uses a single active option when switching between pointer and keyboard", () => {
    const select = new Select(document.body, { selections });
    const trigger = select.element.querySelector("button");
    const items = select.element.querySelectorAll<HTMLElement>('[role="option"]');
    select.openList();
    items[1].dispatchEvent(new Event("pointermove", { bubbles: true }));
    expect(trigger.getAttribute("aria-activedescendant")).toBe(items[1].id);
    press(trigger, "ArrowDown");
    expect(select.element.querySelectorAll("[data-active]")).toHaveLength(1);
    expect(trigger.getAttribute("aria-activedescendant")).toBe(items[2].id);
    press(trigger, "Enter");
    expect(select.value).toBe("c");
    select.dispose();
  });
});
