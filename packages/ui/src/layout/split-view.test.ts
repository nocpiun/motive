import { afterEach, expect, it, vi } from "vitest";

import { SplitView } from "./split-view";

let view: SplitView;

function setup(axis: "x" | "y" = "x") {
  const main = document.createElement("div");
  const start = document.createElement("div");
  const end = document.createElement("div");
  view = new SplitView(document.body, {
    axis,
    main,
    min: 200,
    start: { label: "A", element: start, size: 180, min: 100 },
    end: { label: "B", element: end, size: 160, min: 80 }
  });
  let length = 600;
  Object.defineProperty(view.element, axis === "x" ? "clientWidth" : "clientHeight", { get: () => length });
  view.setSize("start", 180);
  const [first, last] = view.element.querySelectorAll<HTMLElement>("[role=separator]");
  const resize = vi.fn();
  view.onResize(resize);
  return {
    start,
    end,
    first,
    last,
    resize,
    setLength: (value: number) => {
      length = value;
      view.setSize("start", 180);
    }
  };
}

afterEach(() => {
  view.dispose();
  vi.unstubAllGlobals();
});

it("reserves the flexible area and restores preferred sizes after compression and hiding", () => {
  const {
    start,
    end,
    first,
    last,
    resize,
    setLength
  } = setup();
  expect(first.getAttribute("aria-controls")).toBe(start.id);
  expect(first.getAttribute("aria-orientation")).toBe("vertical");
  expect(first.getAttribute("aria-valuemax")).toBe("238");
  expect(last.getAttribute("aria-valuenow")).toBe("160");
  setLength(482);
  expect(end.style.flexBasis).toBe("100px");
  view.setVisible("start", false);
  expect(first.hidden).toBe(true);
  expect(start.hidden).toBe(true);
  expect(end.style.flexBasis).toBe("160px");
  view.setVisible("start", true);
  setLength(600);
  expect(first.hidden).toBe(false);
  expect(end.style.flexBasis).toBe("160px");
  expect(resize).not.toHaveBeenCalled();
});

it("limits keyboard steps, respects reversed panes and resets just one size", () => {
  const { first, last, resize } = setup("y");
  expect(last.getAttribute("aria-orientation")).toBe("horizontal");
  const press = (key: string, shiftKey = false) => {
    last.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey }));
  };
  press("ArrowRight");
  expect(resize).not.toHaveBeenCalled();
  press("ArrowUp", true);
  expect(resize).toHaveBeenCalledWith({ side: "end", size: 192 });
  press("ArrowUp", true);
  expect(last.getAttribute("aria-valuenow")).toBe("218");
  view.setReversed(true);
  press("ArrowUp");
  expect(last.getAttribute("aria-valuenow")).toBe("210");
  view.setSize("start", 124);
  last.dispatchEvent(new MouseEvent("dblclick"));
  expect(last.getAttribute("aria-valuenow")).toBe("160");
  expect(first.getAttribute("aria-valuenow")).toBe("124");
});

it("cancels a drag without committing and releases capture on disposal", () => {
  const { first, resize } = setup();
  first.setPointerCapture = vi.fn();
  first.hasPointerCapture = () => true;
  first.releasePointerCapture = vi.fn();
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
    run();
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const pointer = (type: string, clientX: number) => {
    first.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX }));
  };
  pointer("pointerdown", 10);
  pointer("pointermove", 40);
  expect(first.getAttribute("aria-valuenow")).toBe("210");
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(first.getAttribute("aria-valuenow")).toBe("180");
  pointer("pointerdown", 10);
  pointer("pointercancel", 30);
  expect(resize).not.toHaveBeenCalled();
  pointer("pointerdown", 10);
  pointer("pointerup", -200);
  expect(resize).toHaveBeenCalledWith({ side: "start", size: 100 });
  pointer("pointerdown", 10);
  view.dispose();
  expect(first.releasePointerCapture).toHaveBeenCalledTimes(4);
  expect(first.isConnected).toBe(false);
});

it("resizes both panes at a junction and releases the second axis when leaving it", () => {
  const { start, first, resize } = setup();
  const inner = new SplitView(start, {
    axis: "y",
    main: document.createElement("div"),
    min: 120,
    end: { element: document.createElement("div"), label: "C", size: 150, min: 80 }
  });
  Object.defineProperty(inner.element, "clientHeight", { value: 400 });
  inner.setSize("end", 150);
  const second = inner.element.querySelector<HTMLElement>("[role=separator]");
  const innerResize = vi.fn();
  inner.onResize(innerResize);
  const hitTest = document.elementsFromPoint;
  first.setPointerCapture = vi.fn();
  first.hasPointerCapture = () => false;
  const pointer = (type: string, clientX = 0, clientY = 0) => {
    first.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX, clientY }));
  };
  try {
    document.elementsFromPoint = () => [first, second];
    pointer("pointerenter");
    expect(first.classList.contains("is-junction")).toBe(true);
    expect(second.classList.contains("is-junction")).toBe(true);
    pointer("pointerdown");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(resize).not.toHaveBeenCalled();
    expect(innerResize).not.toHaveBeenCalled();
    pointer("pointerdown");
    pointer("pointerup", 30, -40);
    expect(resize).toHaveBeenCalledWith({ side: "start", size: 210 });
    expect(innerResize).toHaveBeenCalledWith({ side: "end", size: 190 });

    document.elementsFromPoint = () => [first];
    pointer("pointermove");
    expect(first.classList.contains("is-junction")).toBe(false);
    expect(second.classList.contains("is-junction")).toBe(false);
    pointer("pointerdown");
    pointer("pointerup", -10, 60);
    expect(innerResize).toHaveBeenCalledTimes(1);
  } finally {
    document.elementsFromPoint = hitTest;
    inner.dispose();
  }
});
