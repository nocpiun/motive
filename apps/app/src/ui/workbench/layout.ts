const storageKey = "motive:workbench-layout:v1";

export const sizes = {
  left: 240,
  right: 300,
  snapshots: 160,
  observation: 180,
  controls: 100
};

export type Sidebar = "left" | "right";
export type View = "scene" | "library";
export interface Layout {
  sizes: typeof sizes
  view: View
  left?: boolean
  right?: boolean
}

export function defaultLayout(): Layout {
  return { sizes: { ...sizes }, view: "scene" };
}

export function loadLayout(): Layout {
  const layout = defaultLayout();
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if(stored?.view === "library") layout.view = "library";
    if(typeof stored?.left === "boolean") layout.left = stored.left;
    if(typeof stored?.right === "boolean") layout.right = stored.right;
    for(const key of Object.keys(sizes)) {
      const value = stored?.sizes?.[key];
      if(Number.isSafeInteger(value) && value > 0) layout.sizes[key] = value;
    }
  } catch {
    // Invalid or unavailable storage should not block startup.
  }
  return layout;
}

export function saveLayout(layout: Layout) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(layout));
  } catch {
    // Keep layout changes in memory if storage is unavailable.
  }
}

export function sidebars(width: number, layout: Layout, temporary?: Sidebar | null) {
  if(width < 1024) {
    const side = temporary === undefined && width >= 768 ? "left" : temporary;
    return { left: side === "left", right: side === "right" };
  }
  return { left: layout.left ?? true, right: layout.right ?? width >= 1280 };
}
