import { expect, it, vi } from "vitest";

import { Modal } from "./modal";

it("owns its backdrop without the simulator's modal provider", () => {
  const host = document.createElement("div");
  const modal = new Modal(host, { id: "example", title: "Example", closeLabel: "关闭" });
  const dialog = modal.element;
  dialog.show = () => dialog.open = true;
  dialog.close = () => dialog.open = false;
  const closed = vi.fn();
  modal.onClose(closed);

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
