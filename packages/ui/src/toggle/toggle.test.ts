import { describe, expect, it } from "vitest";

import { hoverProvider } from "../hover-widget/hover-provider";
import { Toggle } from "./toggle";

describe("toggle-component-tests", () => {
  const toggle1 = new Toggle(document.body);
  const toggle2 = new Toggle(document.body, { defaultValue: true });
  const disabledToggle = new Toggle(document.body, { disabled: true });

  it("toggle-properties", () => {
    expect(toggle1.element.classList.contains("toggle")).toBeTruthy();
    expect(toggle1.element.getAttribute("aria-checked")).toBe("false");
    expect(toggle2.element.classList.contains("toggle-active")).toBeTruthy();
    expect(toggle2.element.getAttribute("aria-checked")).toBe("true");
    expect(disabledToggle.element.classList.contains("toggle-disabled")).toBeTruthy();
  });

  it("toggle-click", () => {
    toggle1.element.click();
    expect(toggle1.isActive).toBeTruthy();
    expect(toggle1.element.getAttribute("aria-checked")).toBe("true");
    expect(toggle1.element.classList.contains("toggle-active")).toBeTruthy();

    toggle1.element.click();
    expect(toggle1.isActive).toBeFalsy();
    expect(toggle1.element.getAttribute("aria-checked")).toBe("false");
    expect(toggle1.element.classList.contains("toggle-active")).toBeFalsy();

    disabledToggle.element.click();
    expect(disabledToggle.isActive).toBeFalsy();
    expect(disabledToggle.element.classList.contains("toggle-active")).toBeFalsy();
  });

  it("toggle-change", () => {
    let counter = 0;

    toggle1.onDidChange((isActive) => {
      if(isActive) counter++;
    });

    toggle1.element.click();
    expect(counter).toBe(1);
  });

  it("supports a late tooltip and releases it even after an external clear", () => {
    const toggle = new Toggle(document.body);
    const hover = () => toggle.element.dispatchEvent(new MouseEvent("mouseenter"));
    const tooltip = () => document.querySelector(".hover-widget");

    try {
      toggle.setTooltip("First");
      hover();
      expect(tooltip().textContent).toBe("First");

      hoverProvider.clearHoverWidgets();
      toggle.setTooltip("Second");
      hover();
      expect(tooltip().textContent).toBe("Second");

      toggle.setTooltip("");
      expect(tooltip()).toBeNull();
      toggle.setTooltip("Third");
      hover();
    } finally {
      toggle.dispose();
    }
    expect(tooltip()).toBeNull();
  });

  it("toggle-dispose", () => {
    toggle1.dispose();
    toggle2.dispose();
    disabledToggle.dispose();

    expect(toggle1.element).toBeNull();
    expect(toggle2.element).toBeNull();
    expect(disabledToggle.element).toBeNull();
  });
});
