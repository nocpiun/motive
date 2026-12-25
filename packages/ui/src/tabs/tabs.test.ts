import { Boxes } from "lucide";
import {
  afterEach,
  beforeEach,
  expect,
  it,
  vi
} from "vitest";

import { Tabs } from "./tabs";

let host: HTMLDivElement;
let tabs: Tabs;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  tabs = new Tabs(host, { ariaLabel: "Views" });
});

afterEach(() => {
  tabs.dispose();
  host.remove();
});

function add(value: string, disabled = false) {
  const panel = document.createElement("section");
  host.append(panel);
  const tab = tabs.addTab({ value, label: value, panel, disabled });
  return { button: tab.element, panel };
}

it("links tabs to panels and keeps inactive content mounted", () => {
  const first = add("Scene");
  const second = add("Library");
  expect(tabs.element.getAttribute("role")).toBe("tablist");
  expect(tabs.element.getAttribute("aria-label")).toBe("Views");
  expect(first.button.getAttribute("role")).toBe("tab");
  expect(first.button.getAttribute("aria-controls")).toBe(first.panel.id);
  expect(first.panel.getAttribute("role")).toBe("tabpanel");
  expect(first.panel.getAttribute("aria-labelledby")).toBe(first.button.id);
  expect(first.button.tabIndex).toBe(0);
  expect(second.button.tabIndex).toBe(-1);
  expect(second.panel.hidden).toBe(true);

  const change = vi.fn();
  tabs.onDidChange(change);
  second.button.click();
  second.button.click();
  expect(change.mock.calls).toEqual([["Library"]]);
  expect(first.button.getAttribute("aria-selected")).toBe("false");
  expect(first.panel.hidden).toBe(true);
  expect(first.panel.isConnected).toBe(true);
  expect(second.button.getAttribute("aria-selected")).toBe("true");
  expect(second.panel.hidden).toBe(false);
  tabs.value = "Scene";
  expect(first.panel.hidden).toBe(false);
  expect(change).toHaveBeenCalledOnce();
});

it("wraps keyboard selection and skips disabled tabs", () => {
  const disabled = add("File", true);
  const first = add("Scene");
  add("Library", true);
  const last = add("Snapshots");
  expect(tabs.value).toBe("Scene");
  tabs.value = "File";
  disabled.button.click();
  expect(tabs.value).toBe("Scene");
  const press = (key: string) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key }));
  first.button.focus();
  press("ArrowRight");
  expect(document.activeElement).toBe(last.button);
  expect(tabs.value).toBe("Snapshots");
  press("ArrowRight");
  expect(document.activeElement).toBe(first.button);
  press("ArrowLeft");
  expect(document.activeElement).toBe(last.button);
  press("Home");
  expect(document.activeElement).toBe(first.button);
  press("End");
  expect(document.activeElement).toBe(last.button);
  expect(last.button.tabIndex).toBe(0);
  expect(first.button.tabIndex).toBe(-1);
});

it("names icon tabs and restores the caller's panel on disposal", () => {
  const panel = document.createElement("section");
  panel.id = "existing";
  panel.setAttribute("role", "region");
  panel.hidden = true;
  host.append(panel);
  const options = {
    value: "scene",
    label: "Scene",
    panel,
    icon: Boxes,
    iconOnly: true
  };
  const { element } = tabs.addTab(options);
  expect(element.getAttribute("aria-label")).toBe("Scene");
  expect(element.textContent).toBe("");
  expect(element.getAttribute("aria-controls")).toBe("existing");
  expect(panel.hasAttribute("tabindex")).toBe(false);
  expect(() => tabs.addTab(options)).toThrow();
  tabs.dispose();
  expect(element.isConnected).toBe(false);
  expect(panel.hidden).toBe(true);
  expect(panel.getAttribute("role")).toBe("region");
  expect(panel.hasAttribute("aria-labelledby")).toBe(false);
  expect(panel.hasAttribute("tabindex")).toBe(false);
  expect(panel.isConnected).toBe(true);
});
