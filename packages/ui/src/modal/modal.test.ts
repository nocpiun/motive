import { expect, it, vi } from "vitest";

import { Modal } from "./modal";

function createModal() {
  const host = document.createElement("div");
  const modal = new Modal(host, { id: "example", title: "Example", closeLabel: "关闭" });
  const dialog = modal.element;
  dialog.show = () => dialog.open = true;
  dialog.close = () => dialog.open = false;
  const closed = vi.fn();
  modal.onClose(closed);
  return { host, modal, dialog, closed };
}

it("owns its backdrop without the simulator's modal provider", () => {
  const { host, modal, dialog, closed } = createModal();
  modal.show();
  modal.show();
  expect(host.querySelectorAll(".modal-dialog-backdrop")).toHaveLength(1);
  const button = dialog.querySelector("button");
  expect(button.getAttribute("aria-label")).toBe("关闭");
  button.click();
  expect(closed).toHaveBeenCalledTimes(1);
  expect(host.querySelector(".modal-dialog-backdrop")).toBeNull();

  modal.show();
  modal.dispose();
  expect(host.childElementCount).toBe(0);
  expect(closed).toHaveBeenCalledTimes(2);
});

it("dismisses immediately on a backdrop click but ignores clicks inside the dialog", () => {
  const { host, modal, dialog, closed } = createModal();
  modal.show();
  dialog.querySelector<HTMLElement>(".modal-dialog-body").click();
  expect(dialog.open).toBe(true);
  expect(closed).not.toHaveBeenCalled();

  host.querySelector<HTMLElement>(".modal-dialog-backdrop").click();
  expect(dialog.open).toBe(false);
  expect(host.querySelector(".modal-dialog-backdrop")).toBeNull();
  expect(closed).toHaveBeenCalledTimes(1);
  modal.dispose();
});

it("closes synchronously even during the opening transition and can reopen immediately", () => {
  const { host, modal, dialog, closed } = createModal();
  modal.show();
  Object.assign(dialog, {
    getAnimations: () => [{ transitionProperty: "opacity", finished: Promise.resolve() }]
  });
  modal.close();
  expect(dialog.open).toBe(false);
  expect(host.querySelector(".modal-dialog-backdrop")).toBeNull();
  expect(closed).toHaveBeenCalledTimes(1);

  modal.show();
  dialog.dispatchEvent(new Event("close"));
  expect(dialog.open).toBe(true);
  expect(host.querySelectorAll(".modal-dialog-backdrop")).toHaveLength(1);
  expect(closed).toHaveBeenCalledTimes(1);
  modal.dispose();
});
