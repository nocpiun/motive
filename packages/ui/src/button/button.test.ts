import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";
import { List, Menu } from "lucide";

import { Button } from "./button";

describe("Button", () => {
  let button: Button;

  afterEach(() => button.dispose());

  it("defaults to a medium solid secondary button that does not submit a form", () => {
    button = new Button(document.body, { text: "Open" });
    expect(button.color).toBe("secondary");
    expect(button.variant).toBe("solid");
    expect(button.size).toBe("medium");
    expect(button.element.type).toBe("button");
    expect(button.element.disabled).toBe(false);
    expect(button.loading).toBe(false);
  });

  it("changes color, appearance and size independently without replacing the button", () => {
    button = new Button(document.body, { text: "New", color: "primary", variant: "outline", size: "small" });
    const element = button.element;
    const click = vi.fn();
    button.onClick(click);
    expect(element.matches(".button-primary.button-outline.button-small")).toBe(true);
    button.color = "danger";
    button.variant = "ghost";
    button.size = "large";
    expect(element.matches(".button-danger.button-ghost.button-large")).toBe(true);
    expect(element.matches(".button-primary, .button-outline, .button-small")).toBe(false);
    element.click();
    expect(click).toHaveBeenCalledOnce();
  });

  it("keeps the original content and prevents clicks and context menus while loading", () => {
    button = new Button(document.body, {
      text: "Save",
      icon: Menu,
      loading: true,
      contextMenuItems: [{ text: "Save as" }]
    });
    const click = vi.fn();
    button.onClick(click);
    const element = button.element;
    const icon = element.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(element.textContent).toBe("Save");
    expect(element.disabled).toBe(true);
    expect(element.getAttribute("aria-busy")).toBe("true");
    element.click();
    element.dispatchEvent(new MouseEvent("click"));
    element.dispatchEvent(new MouseEvent("contextmenu"));
    expect(click).not.toHaveBeenCalled();
    expect(document.querySelector(".context-menu")).toBeNull();

    button.loading = false;
    expect(element.hasAttribute("aria-busy")).toBe(false);
    expect(element.querySelector("svg")).toBe(icon);
    element.click();
    expect(click).toHaveBeenCalledOnce();
  });

  it("keeps the accessible name and icon when an icon-only button finishes loading", () => {
    button = new Button(document.body, { icon: Menu, tooltip: "Menu", loading: true });
    const element = button.element;
    const icon = element.querySelector("svg");
    expect(element.matches('.button-icon-only[aria-busy="true"]:disabled')).toBe(true);
    expect(element.getAttribute("aria-label")).toBe("Menu");
    expect(element.textContent).toBe("");

    button.loading = false;
    expect(element.getAttribute("aria-label")).toBe("Menu");
    expect(element.querySelector("svg")).toBe(icon);
    expect(element.disabled).toBe(false);
  });

  it("keeps manual disabling independent of loading", () => {
    button = new Button(document.body, { text: "Save", disabled: true });
    const click = vi.fn();
    button.onClick(click);
    button.loading = true;
    button.loading = false;
    expect(button.disabled).toBe(true);
    button.element.click();
    expect(click).not.toHaveBeenCalled();
    button.loading = true;
    button.disabled = false;
    expect(button.element.disabled).toBe(true);
    button.loading = false;
    expect(button.element.disabled).toBe(false);
  });

  it("updates icon-only names and replaces icons without duplicating them", () => {
    button = new Button(document.body, { icon: Menu, tooltip: "Menu" });
    expect(button.element.matches(".button-icon-only")).toBe(true);
    expect(button.element.getAttribute("aria-label")).toBe("Menu");
    const icon = button.element.querySelector("svg");
    button.setIcon(List);
    button.setTooltip("List");
    expect(button.element.querySelectorAll("svg")).toHaveLength(1);
    expect(button.element.querySelector("svg")).not.toBe(icon);
    expect(button.element.getAttribute("aria-label")).toBe("List");
  });

  it("keeps an explicit label when changing or clearing the tooltip", () => {
    button = new Button(document.body, { icon: List, ariaLabel: "Open list" });
    button.setTooltip("Show all");
    button.element.dispatchEvent(new MouseEvent("mouseenter"));
    expect(document.querySelector(".hover-widget-content").textContent).toBe("Show all");
    button.setTooltip("More");
    expect(document.querySelector(".hover-widget-content").textContent).toBe("More");
    button.setTooltip("");
    expect(document.querySelector(".hover-widget")).toBeNull();
    expect(button.element.getAttribute("aria-label")).toBe("Open list");
  });

  it("dismisses the tooltip before opening a context menu", () => {
    button = new Button(document.body, {
      text: "View",
      tooltip: "Preview",
      contextMenuItems: [{ text: "Open" }]
    });
    const element = button.element;
    element.dispatchEvent(new MouseEvent("mouseenter"));
    expect(document.querySelector(".hover-widget")).not.toBeNull();

    element.dispatchEvent(new MouseEvent("contextmenu"));
    expect(document.querySelector(".hover-widget")).toBeNull();
    expect(document.querySelector(".context-menu")).not.toBeNull();

    element.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true
    }));
    expect(document.querySelector(".context-menu")).toBeNull();
  });

  it("dismisses the tooltip on pointer leave, Escape and disposal", () => {
    button = new Button(document.body, { text: "View", tooltip: "Preview" });
    const element = button.element;
    element.dispatchEvent(new MouseEvent("mouseenter"));
    expect(document.querySelectorAll(".hover-widget")).toHaveLength(1);
    element.dispatchEvent(new MouseEvent("mouseleave"));
    expect(document.querySelector(".hover-widget")).toBeNull();
    element.focus();
    expect(document.querySelectorAll(".hover-widget")).toHaveLength(1);
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.querySelector(".hover-widget")).toBeNull();
    element.dispatchEvent(new MouseEvent("mouseenter"));
    button.dispose();
    expect(document.querySelector(".hover-widget")).toBeNull();
    expect(button.element).toBeNull();
  });

  it("shows only the latest tooltip when switching from the pointer to the keyboard", () => {
    button = new Button(document.body, { icon: Menu, tooltip: "Menu" });
    const other = new Button(document.body, { icon: List, tooltip: "List" });
    button.element.dispatchEvent(new MouseEvent("mouseenter"));
    other.element.focus();
    expect(document.querySelectorAll(".hover-widget")).toHaveLength(1);
    expect(document.querySelector(".hover-widget").textContent).toBe("List");
    button.setTooltip("Options");
    button.element.dispatchEvent(new MouseEvent("mouseleave"));
    expect(document.querySelector(".hover-widget").textContent).toBe("List");
    other.dispose();
    button.element.focus();
    expect(document.querySelector(".hover-widget").textContent).toBe("Options");
  });
});
