import type { Render } from "@/simulator/render/render";
import {
  beforeAll,
  describe,
  expect,
  it,
  vi
} from "vitest";

import { Settings } from "@/common/settings";
import { settingsStorageKey } from "@/common/global";
import { bindTheme, isDarkMode } from "@/common/theme";
import { Panel } from "@/ui/panel/panel";
import { StatusBar } from "@/ui/status-bar/status-bar";
import { toastProvider } from "@/ui/toast";
import { Workbench } from "@/ui/workbench/workbench";

import { TestModal } from "./test-modal";
import { modalProvider } from "./modal-provider";

// jsdom does not implement the dialog methods.
beforeAll(() => {
  HTMLDialogElement.prototype.show = vi.fn(function(this: HTMLDialogElement) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function(this: HTMLDialogElement) {
    this.open = false;
  });
});

describe("modal-component-tests", () => {
  const modal = new TestModal(document.body);

  it("modal-properties", () => {
    expect(modal.element.classList.contains("modal-dialog")).toBeTruthy();
    expect(modal.element.id).toBe("test");
    expect(modal.element.open).toBeFalsy();
    expect(modal.element.classList.contains("opened")).toBeFalsy();
  });

  it("modal-content", () => {
    expect(modal.element.querySelector(".modal-dialog-icon").childNodes.length).toBe(1);
    expect(modal.element.querySelector(".modal-dialog-title").textContent).toBe("Test Modal");

    expect(modal.element.querySelector(".footer-right-split").childNodes.length).toBe(1);
    expect(modal.element.querySelector(".footer-left-split").childNodes.length).toBe(1);

    expect(document.getElementById("modal.test.test-btn-1").textContent).toBe("Test Footer Button 1");
    expect(document.getElementById("modal.test.test-btn-2").textContent).toBe("Test Footer Button 2");
  });

  it("modal-show", () => {
    let counter = 0;

    modal.onShow(() => {
      counter++;
    });

    modal.show();

    expect(modal.element.open).toBeTruthy();
    expect(modal.element.classList.contains("opened")).toBeTruthy();
    expect(counter).toBe(1);
  });

  it("modal-set-title", () => {
    modal.changeTitle();

    expect(modal.element.querySelector(".modal-dialog-title").textContent).toBe("Changed Test Modal");
  });

  it("modal-close", () => {
    let counter = 0;

    modal.onClose(() => {
      counter++;
    });

    modal.close();

    expect(modal.element.open).toBeFalsy();
    expect(modal.element.classList.contains("opened")).toBeFalsy();
    expect(counter).toBe(1);
  });

  it("modal-show-with-data", () => {
    let counter = 0;

    modal.onShow(({ num }) => {
      counter += num;
    });

    modal.show({ num: 10 });

    expect(modal.element.open).toBeTruthy();
    expect(modal.element.classList.contains("opened")).toBeTruthy();
    expect(counter).toBe(10);

    modal.close();
  });

  it("modal-dispose", () => {
    modal.dispose();

    expect(modal.element).toBeNull();
  });
});

describe("modal-provider-tests", () => {
  it("get-modal-provider", () => {
    expect(modalProvider).toBeDefined();
  });

  it("open-specific-modal", () => {
    expect(modalProvider.getCurrentModal()).toBeNull();

    modalProvider.open("test");

    const modal = modalProvider.getCurrentModal();
    expect(modal.element.open).toBeTruthy();

    modalProvider.open("test"); // open modal twice times
    expect(modal.element.open).toBeTruthy();

    modalProvider.closeAll();
  });

  it("open-specific-modal-with-data", () => {
    modalProvider.open("test", { num: 10 });

    const modal = modalProvider.getCurrentModal() as TestModal;
    expect(modal.element.open).toBeTruthy();
    expect(modal.data).toStrictEqual({ num: 10 });
  });

  it("close-all-modals", () => {
    modalProvider.closeAll();

    expect(modalProvider.getCurrentModal()).toBeNull();
  });
});

describe("modal state and drafts", () => {
  it("previews dark mode and only persists it on save", () => {
    const settings = Settings.get();
    const original = settings.getValues();
    const binding = bindTheme();
    const toggle = () => document.querySelector<HTMLButtonElement>(
      '#settings [data-field="darkMode"] [role="switch"]'
    );

    try {
      settings.setValue("darkMode", false);
      const stored = localStorage.getItem(settingsStorageKey);
      modalProvider.open("settings");
      toggle().click();
      expect(isDarkMode()).toBe(true);
      expect(localStorage.getItem(settingsStorageKey)).toBe(stored);
      document.getElementById("modal.settings.cancel").click();
      expect(isDarkMode()).toBe(false);

      modalProvider.open("settings");
      expect(toggle().getAttribute("aria-checked")).toBe("false");
      toggle().click();
      document.getElementById("modal.settings.save").click();
      const saved = JSON.parse(localStorage.getItem(settingsStorageKey));
      expect(isDarkMode()).toBe(true);
      expect(saved.darkMode).toBe(true);

      modalProvider.open("settings");
      expect(toggle().getAttribute("aria-checked")).toBe("true");
      document.getElementById("modal.settings.recover").click();
      expect(isDarkMode()).toBe(false);
      modalProvider.closeAll();
      expect(isDarkMode()).toBe(true);
      expect(settings.getValue("darkMode")).toBe(true);
    } finally {
      modalProvider.closeAll();
      toastProvider.closeToast();
      settings.setValues(original);
      binding.dispose();
    }
  });

  it("blocks scene navigation until the last modal releases auto-pause", () => {
    const view = new Workbench(document.body);
    const tree = view.element.querySelector(".wb-scenes");
    const tabs = view.sceneTabs.element;
    try {
      modalProvider.open("test");
      expect(tabs.closest("[inert]")).toBeTruthy();
      expect(tree.closest("[inert]")).toBeTruthy();
      modalProvider.open("about");
      expect(tabs.closest("[inert]")).toBeTruthy();
      expect(tree.closest("[inert]")).toBeTruthy();
      modalProvider.closeAll();
      expect(tabs.closest("[inert]")).toBeNull();
      expect(tree.closest("[inert]")).toBeNull();
    } finally {
      modalProvider.closeAll();
      view.dispose();
    }
  });

  it("opens About from the version button until the status bar is disposed", () => {
    const statusBar = new StatusBar(document.body);
    const version = statusBar.element.querySelector("button");
    try {
      version.click();
      expect(modalProvider.getCurrentModal().id).toBe("about");
      expect(modalProvider.getCurrentModal().element.open).toBe(true);
    } finally {
      modalProvider.closeAll();
      statusBar.dispose();
    }

    version.click();
    expect(modalProvider.getCurrentModal()).toBeNull();
  });

  it("closes once, clears the current modal and ignores redundant closes", () => {
    const closed = vi.fn();
    const listener = modalProvider.onModalClose(closed);
    modalProvider.open("test");
    const modal = modalProvider.getCurrentModal();
    modal.close();
    modal.close();
    expect(modalProvider.getCurrentModal()).toBeNull();
    modalProvider.open("test");
    modalProvider.closeAll();
    modalProvider.closeAll();
    expect(closed).toHaveBeenCalledTimes(2);
    listener.dispose();
  });

  it("replaces a modal immediately without stacking backdrops", () => {
    modalProvider.open("test");
    const dialog = modalProvider.getCurrentModal().element;
    try {
      modalProvider.open("about");
      expect(dialog.open).toBe(false);
      expect(document.querySelectorAll(".modal-dialog-backdrop")).toHaveLength(1);
      expect(modalProvider.getCurrentModal().id).toBe("about");
    } finally {
      modalProvider.closeAll();
    }
  });

  it.each([false, true])("preserves pause state across modal replacements (paused=%s)", (paused) => {
    const panel = new Panel(document.body);
    const renderer = {
      isPaused: paused,
      pause: vi.fn(() => renderer.isPaused = true),
      unpause: vi.fn(() => renderer.isPaused = false)
    };
    panel.linkRenderer(renderer as unknown as Render);
    modalProvider.open("test");
    modalProvider.open("about");
    expect(renderer.isPaused).toBe(true);
    expect(renderer.unpause).not.toHaveBeenCalled();
    modalProvider.getCurrentModal().close();
    expect(renderer.unpause).toHaveBeenCalledTimes(paused ? 0 : 1);
    expect(renderer.isPaused).toBe(paused);
    panel.dispose();
  });

  it("closes the topmost menu before its dialog on Escape", () => {
    modalProvider.open("settings");
    const dialog = modalProvider.getCurrentModal().element;
    const selector = dialog.querySelector<HTMLElement>(".select-button");
    selector.click();
    expect(selector.getAttribute("aria-expanded")).toBe("true");
    selector.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(selector.getAttribute("aria-expanded")).toBe("false");
    expect(dialog.open).toBe(true);
    selector.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(modalProvider.getCurrentModal()).toBeNull();
  });

  it("keeps interface preferences separate from physical parameters after restoring defaults", () => {
    modalProvider.open("settings");
    try {
      const dialog = modalProvider.getCurrentModal().element;
      document.getElementById("modal.settings.recover").click();
      const groups = dialog.querySelectorAll("fieldset");
      expect(groups).toHaveLength(2);
      expect(groups[0].querySelector('[data-field="language"] .form-item-description')).not.toBeNull();
      expect(groups[1].querySelector('[data-field="wallMode"] [role="switch"]')).not.toBeNull();
      const gravity = groups[1].querySelector('[data-field="gravity"]');
      expect(gravity.querySelector(".form-item-symbol").textContent).toBe("g");
      expect(gravity.querySelector(".form-item-unit").textContent).toBe("m/s²");
    } finally {
      modalProvider.closeAll();
    }
  });

  it("shows range errors without persisting changes and restores defaults in place", () => {
    const stored = localStorage.getItem(settingsStorageKey);
    modalProvider.open("settings");
    try {
      const dialog = modalProvider.getCurrentModal().element;
      const field = dialog.querySelector('[data-field="damping"]');
      const input = field.querySelector("input");
      input.value = "1.2";
      document.getElementById("modal.settings.save").click();
      expect(dialog.open).toBe(true);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(field.querySelector('[role="alert"]').textContent).toContain("1");
      document.getElementById("modal.settings.recover").click();
      expect(dialog.contains(input)).toBe(true);
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(localStorage.getItem(settingsStorageKey)).toBe(stored);
    } finally {
      modalProvider.closeAll();
    }
  });

  it("only persists restored defaults when saved", () => {
    const settings = Settings.get();
    const original = settings.getValue("gravity");
    settings.setValue("gravity", 9.8);
    const stored = localStorage.getItem(settingsStorageKey);
    try {
      modalProvider.open("settings");
      document.getElementById("modal.settings.recover").click();
      const restored = document.querySelector<HTMLInputElement>('[data-field="gravity"] input').valueAsNumber;
      document.getElementById("modal.settings.cancel").click();
      expect(settings.getValue("gravity")).toBe(9.8);
      expect(localStorage.getItem(settingsStorageKey)).toBe(stored);
      modalProvider.open("settings");
      document.getElementById("modal.settings.recover").click();
      document.getElementById("modal.settings.save").click();
      expect(settings.getValue("gravity")).toBe(restored);
    } finally {
      modalProvider.closeAll();
      settings.setValue("gravity", original);
    }
  });

  it("validates mass in the object dialog and submits only the edited values", () => {
    const obj = {
      type: "ball",
      getSettings: () => ({ name: "A", mass: 1 }),
      applySettings: vi.fn()
    };
    modalProvider.open("object-settings", { obj, remove: vi.fn() });
    const dialog = modalProvider.getCurrentModal().element;
    const mass = dialog.querySelector('[data-field="mass"]');
    expect(mass.querySelector(".form-item-unit").textContent).toBe("kg");
    const input = mass.querySelector("input");
    const save = document.getElementById("modal.object-settings.save");
    for(const value of ["0", "", "-1", "1e-320"]) {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      save.click();
      expect(dialog.open).toBe(true);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(obj.applySettings).not.toHaveBeenCalled();
    }
    input.value = ".25";
    save.click();
    expect(obj.applySettings).toHaveBeenCalledExactlyOnceWith({ name: "A", mass: .25 });
    expect(dialog.open).toBe(false);
  });

  it("keeps an invalid edit visible until corrected, without mutating other objects", () => {
    const objects = ["A", "B"].map((id) => ({
      id,
      name: id,
      type: "ball",
      getSettings: () => ({ name: id, mass: 1 }),
      applySettings: vi.fn()
    }));
    modalProvider.open("manager", { objects });
    const dialog = modalProvider.getCurrentModal().element;
    const rows = dialog.querySelectorAll<HTMLElement>(".object-list-item");
    const mass = dialog.querySelector<HTMLInputElement>('[data-field="mass"] input');
    mass.value = "0";
    rows[1].click();
    expect(rows[0].classList.contains("active")).toBe(true);
    expect(dialog.querySelector('[data-field="mass"] input')).toBe(mass);
    expect(mass.getAttribute("aria-invalid")).toBe("true");
    document.getElementById("modal.manager.save").click();
    expect(dialog.open).toBe(true);
    expect(objects[0].applySettings).not.toHaveBeenCalled();
    expect(objects[1].applySettings).not.toHaveBeenCalled();
    modalProvider.closeAll();
  });

  it("keeps object drafts across selection, applies only the selected one and saves all drafts", () => {
    const objects = ["A", "B"].map((name) => ({
      id: name,
      name,
      type: "block",
      getSettings() { return { name: this.name, mass: 1 }; },
      applySettings(values) { this.name = values.name; }
    }));
    const names = () => objects.map((item) => item.name);
    modalProvider.open("manager", { objects });
    const modal = modalProvider.getCurrentModal();
    const field = () => modal.element.querySelector("input");
    const rows = modal.element.querySelectorAll<HTMLElement>(".object-list-item");
    field().value = "C";
    rows[1].click();
    field().value = "D";
    rows[0].click();
    expect(field().value).toBe("C");
    expect(names()).toEqual(["A", "B"]);
    document.getElementById("modal.manager.apply").click();
    expect(rows[0].querySelector(".object-name").textContent).toBe("C");
    expect(names()).toEqual(["C", "B"]);
    field().value = "E";
    document.getElementById("modal.manager.save").click();
    expect(names()).toEqual(["E", "D"]);
    modalProvider.open("manager", { objects });
    field().value = "F";
    document.getElementById("modal.manager.cancel").click();
    expect(names()).toEqual(["E", "D"]);
  });
});
