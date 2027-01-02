import { expect, it, vi } from "vitest";

import { Button } from "@motive/ui";
import { getVersionString } from "@/common/global";
import { $ } from "@/common/i18n";
import { Settings } from "@/common/settings";

import { StatusBar } from "./status-bar";
import { StatusBarButton } from "./status-bar-button";

it("updates the canvas dimensions and FPS without replacing the version button", () => {
  const settings = Settings.get();
  const fps = settings.getValue("fps");
  const bar = new StatusBar(document.body);
  const version = bar.element.querySelector('[aria-haspopup="dialog"]');

  try {
    settings.setValue("fps", true);
    bar.showDimensions(799.8, 600.3);
    bar.showFPS(48);
    expect(bar.element.textContent).toContain("800 × 600");
    expect(bar.element.textContent).toContain("FPS: 48.00");

    settings.setValue("fps", false);
    bar.showDimensions(640, 480);
    bar.showFPS(30);
    expect(bar.element.textContent).toContain("640 × 480");
    expect(bar.element.textContent).not.toContain("FPS:");
    expect(bar.element.querySelector('[aria-haspopup="dialog"]')).toBe(version);
  } finally {
    bar.dispose();
    settings.setValue("fps", fps);
  }
});

it.each(["1234567890abcdef1234567890abcdef12345678", ""])(
  "shows the build revision when available (%s)",
  (commit) => {
    vi.stubEnv("VITE_COMMIT_HASH", commit);
    const bar = new StatusBar(document.body);
    try {
      const version = bar.element.querySelector('[aria-haspopup="dialog"]');
      const suffix = commit ? " 1234567" : "";
      expect(version.textContent).toBe(getVersionString() + suffix);
      expect(version.getAttribute("title")).toBe(commit || null);
      expect(version.getAttribute("aria-haspopup")).toBe("dialog");
      expect(version.getAttribute("aria-label")).toContain($("panel.tooltip.about"));
    } finally {
      bar.dispose();
      vi.unstubAllEnvs();
    }
  }
);

it("uses the ghost button states and releases the status bar button", () => {
  const button = new StatusBarButton(document.body, { text: "Test" });
  const { element } = button;
  const clicked = vi.fn();
  button.onClick(clicked);

  expect(button).toBeInstanceOf(Button);
  expect(button.size).toBe("small");
  expect(button.variant).toBe("ghost");
  expect(element.textContent).toBe("Test");
  expect(element.hasAttribute("aria-haspopup")).toBe(false);

  button.disabled = true;
  element.click();
  expect(clicked).not.toHaveBeenCalled();

  button.disabled = false;
  element.click();
  expect(clicked).toHaveBeenCalledTimes(1);

  button.dispose();
  element.click();
  expect(clicked).toHaveBeenCalledTimes(1);
  expect(element.isConnected).toBe(false);
});

it("displays metre coordinates only over a canvas and hides zoom without a scene", () => {
  const bar = new StatusBar(document.body);
  try {
    const coordinates = bar.element.querySelector(".status-bar-coordinates");
    const zoom = bar.element.querySelector<HTMLButtonElement>(".status-bar-metrics button");
    bar.showCoordinates({ x: -1.2358, y: -.00001 });
    expect(coordinates.textContent).toBe("x -1.236 m  y 0.000 m");
    bar.showCoordinates(null);
    expect(coordinates.textContent).toBe("");
    bar.showZoom(null);
    expect(zoom.hidden).toBe(true);

    const onFit = vi.fn();
    bar.onFit(onFit);
    bar.showZoom(1.5);
    expect(zoom.hidden).toBe(false);
    expect(zoom.textContent).toBe("150%");
    zoom.click();
    expect(onFit).toHaveBeenCalledOnce();
  } finally {
    bar.dispose();
  }
});
