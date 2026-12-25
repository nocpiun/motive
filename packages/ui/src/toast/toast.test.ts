import { afterAll, describe, expect, it } from "vitest";

import { registerProvider } from "../provider";
import { ToastProvider } from "./toast-provider";
import { Toast } from "./toast";

describe("toast-component-tests", () => {
  const toast = new Toast(document.body, { text: "test toast" });
  const toastWithTitle = new Toast(document.body, {
    title: "Test Title",
    text: "test toast with title",
    variant: "danger"
  });

  it("toast-properties", () => {
    expect(Array.from(toast.element.classList)).toStrictEqual(["toast", "toast-secondary"]);
    expect(Array.from(toastWithTitle.element.classList)).toStrictEqual(["toast", "toast-danger"]);

    expect(toast.text).toBe("test toast");
    expect(toastWithTitle.text).toBe("test toast with title");
    expect(toastWithTitle.title).toBe("Test Title");
  });

  it("updates the existing toast when its variant changes", () => {
    const message = new Toast(document.body, { text: "Notice" });
    const element = message.element;
    message.variant = "success";

    expect(element.classList.contains("toast-secondary")).toBe(false);
    expect(element.classList.contains("toast-success")).toBe(true);
    expect(message.element).toBe(element);
    message.dispose();
  });

  it("releases pending animations when disposed immediately", () => {
    toast.dispose();
    toast.dispose();
    toastWithTitle.dispose();
    expect(toast.element).toBeNull();
    expect(toastWithTitle.element).toBeNull();
  });
});

it("keeps a registered provider when a separate instance is disposed", () => {
  const registered = registerProvider(ToastProvider);
  try {
    const standalone = new ToastProvider();
    standalone.dispose();
    expect(() => registerProvider(ToastProvider)).toThrow(/twice/);
  } finally {
    registered.dispose();
  }

  registerProvider(ToastProvider).dispose();
});

describe("toast-provider-tests", () => {
  const toastProvider = new ToastProvider("关闭");

  afterAll(() => toastProvider.dispose());

  it("uses the supplied label and closes only its own toast", () => {
    const toast = toastProvider.showToast("Hello");
    const standalone = new Toast(document.body, { text: "Independent" });
    standalone.element.querySelector("button").click();
    expect(standalone.element).toBeNull();
    const close = toast.element.querySelector("button");
    expect(close.getAttribute("aria-label")).toBe("关闭");
    close.click();
    expect(toast.element).toBeNull();
  });

  it("show-toast", () => {
    const toastElement = toastProvider.showToast("test toast").element;

    expect(toastElement).toBeDefined();
    expect(toastElement.querySelector(".toast-text").textContent).toBe("test toast");
  });

  it("show-title-toast", () => {
    const toastElement = toastProvider.showTitleToast(
      "Test Title",
      "test toast with title",
      3000,
      "danger"
    ).element;

    expect(toastElement).toBeDefined();
    expect(toastElement.querySelector(".toast-title").textContent).toBe("Test Title");
    expect(toastElement.querySelector(".toast-text").textContent).toBe("test toast with title");
  });

  it("close-toast", () => {
    toastProvider.closeToast();
    expect(document.querySelector("#toast-provider .toast")).toBeNull();
  });
});
