import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import { Button } from "./button/button";
import { contextMenuProvider } from "./context-menu/context-menu-provider";
import { Form } from "./form/form";
import { Input } from "./form/input/input";
import { Select } from "./form/select/select";
import { Switcher } from "./switcher/switcher";
import { Toggle } from "./toggle/toggle";

const selections = [{ text: "One", value: "1" }, { text: "Two", value: "2" }];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("component state", () => {
  it("keeps defaults and caller options separate from each instance", () => {
    const first = new Toggle(document.body);
    first.disabled = true;
    const second = new Toggle(document.body);
    expect(second.disabled).toBe(false);
    const options = Object.freeze({ text: "Label" });
    const button = new Button(document.body, options);
    button.disabled = true;
    expect(options).toEqual({ text: "Label" });
    first.dispose();
    second.dispose();
    button.dispose();
  });

  it("accepts omitted options and safely disposes twice", () => {
    for(const component of [new Button(document.body), new Input(document.body), new Form(document.body)]) {
      component.dispose();
      component.dispose();
      expect(component.element).toBeNull();
    }
  });

  it("blocks interaction when disabled, closes the list and can be enabled again", () => {
    const select = new Select(document.body, { selections });
    const trigger = select.element.querySelector("button");
    trigger.click();
    select.disabled = true;
    expect(select.disabled).toBe(true);
    expect(trigger.disabled).toBe(true);
    trigger.click();
    expect(select.element.classList.contains("opened")).toBe(false);
    select.disabled = false;
    trigger.click();
    expect(select.element.classList.contains("opened")).toBe(true);
    select.dispose();
  });

  it("keeps assignment and reset silent, emitting one value per selection", () => {
    const select = new Select(document.body, { selections, defaultValue: "2" });
    const changed = vi.fn();
    select.onDidChange(changed);
    select.select("1");
    select.select("1");
    select.reset();
    expect(select.value).toBe("2");
    select.value = "1";
    expect(changed.mock.calls).toEqual([["1"]]);
    select.dispose();
  });

  it("uses boolean values for both toggle controls and ignores readonly interaction", () => {
    for(const item of [new Toggle(document.body), new Switcher(document.body, { text: "Wall" })]) {
      const changed = vi.fn();
      item.onDidChange(changed);
      item.value = true;
      item.readOnly = true;
      item.element.click();
      expect(item.value).toBe(true);
      item.readOnly = false;
      item.element.click();
      item.reset();
      expect(item.value).toBe(false);
      expect(changed.mock.calls).toEqual([[false]]);
      item.dispose();
    }
  });

  it("does not submit or validate a form when interacting with its buttons", () => {
    const form = new Form(document.body);
    form.registerList({
      gravity: { name: "Gravity", controlOptions: { type: "number" } },
      choice: { name: "Choice", type: "select", controlOptions: { selections } },
      wall: { name: "Wall", type: "switcher" }
    }, { gravity: 9.8, choice: "1", wall: false });
    const submitted = vi.fn();
    const invalid = vi.fn();
    form.element.addEventListener("submit", submitted);
    const input = form.element.querySelector("input");
    input.addEventListener("invalid", invalid);
    input.value = "";
    form.element.querySelector<HTMLButtonElement>(".select-button").click();
    input.value = "2.5";
    form.element.querySelectorAll<HTMLButtonElement>(".select-list-item button")[1].click();
    form.element.querySelector<HTMLButtonElement>(".switcher").click();
    expect(invalid).not.toHaveBeenCalled();
    expect(submitted).not.toHaveBeenCalled();
    expect(form.submit()).toStrictEqual({ gravity: 2.5, choice: "2", wall: true });
    form.dispose();
  });

  it("emits input during editing and commits a valid change just once", () => {
    const input = new Input(document.body, { type: "number", defaultValue: "3", minValue: 0 });
    const edited = vi.fn();
    const changed = vi.fn();
    input.onInput(edited);
    input.onDidChange(changed);
    for(const value of ["-1", "2.5", "2.5"]) {
      input.element.value = value;
      input.element.dispatchEvent(new Event("input"));
      input.element.dispatchEvent(new Event("change"));
    }
    input.value = "8";
    input.reset();
    expect(input.value).toBe("3");
    expect(edited.mock.calls).toEqual([["-1"], ["2.5"], ["2.5"]]);
    expect(changed.mock.calls).toEqual([["2.5"]]);
    input.dispose();
  });

  it("enforces text limits for paste, composition and programmatic values", () => {
    const input = new Input(document.body, { maxLength: 1 });
    input.element.value = "ABCDE";
    input.element.dispatchEvent(new Event("input"));
    expect(input.value).toBe("A");
    input.element.dispatchEvent(new Event("compositionstart"));
    input.element.value = "zhong";
    input.element.dispatchEvent(new InputEvent("input", { isComposing: true }));
    expect(input.value).toBe("zhong");
    input.element.value = "中文";
    input.element.dispatchEvent(new Event("compositionend"));
    expect(input.value).toBe("中");
    input.value = "XYZ";
    expect(input.value).toBe("X");
    input.dispose();
  });

  it("removes a menu and its registration when the invoking button is destroyed", () => {
    const button = new Button(document.body, { text: "Open", contextMenuItems: [{ text: "Action" }] });
    const element = button.element;
    element.dispatchEvent(new MouseEvent("contextmenu"));
    expect(document.querySelector(".context-menu")).not.toBeNull();
    button.dispose();
    element.dispatchEvent(new MouseEvent("contextmenu"));
    expect(document.querySelector(".context-menu")).toBeNull();
  });

  it("releases global listeners, including submenus", () => {
    const addBody = vi.spyOn(document.body, "addEventListener");
    const removeBody = vi.spyOn(document.body, "removeEventListener");
    const addWindow = vi.spyOn(window, "addEventListener");
    const removeWindow = vi.spyOn(window, "removeEventListener");
    for(let i = 0; i < 5; i++) {
      const select = new Select(document.body, { selections });
      select.openList();
      select.dispose();
      const menu = contextMenuProvider.createContextMenu([{ text: "Test", subItems: [{ text: "Child" }] }],{ x: 0, y: 0 }, "bottom-right");
      menu.element.firstElementChild.dispatchEvent(new MouseEvent("mouseenter"));
      contextMenuProvider.clearContextMenus();
    }
    for(const [name, fn] of addBody.mock.calls) {
      if(name === "mousedown" || name === "keydown") expect(removeBody).toHaveBeenCalledWith(name, fn);
    }
    for(const [name, fn] of addWindow.mock.calls) {
      if(name === "blur") expect(removeWindow).toHaveBeenCalledWith(name, fn);
    }
  });
});
