const storageKey = "motive:workbench-layout:v1";

export const sizes = {
  left: 240,
  right: 300,
  scene: 260,
  library: 220,
  snapshots: 160,
  properties: 320,
  observation: 180,
  controls: 100
};

export const panelIds = ["scene", "library", "snapshots", "properties", "observation"] as const;
export type PanelId = typeof panelIds[number];
export type Sidebar = "left" | "right";

export interface PanelGroups {
  /** The first panel supplies its tab's icon and label. */
  tabs: PanelId[][]
  view: PanelId | null
  rightPanels: PanelId[]
}

export interface Layout extends PanelGroups {
  sizes: typeof sizes
  left?: boolean
  right?: boolean
}

export function defaultLayout(): Layout {
  return {
    sizes: { ...sizes },
    tabs: [["scene", "snapshots"], ["library"]],
    view: "scene",
    rightPanels: ["properties", "observation"]
  };
}

function validGroups(tabs: unknown, right: unknown) {
  if(!Array.isArray(tabs) || !Array.isArray(right)) return false;
  if(tabs.some((group) => !Array.isArray(group) || !group.length)) return false;

  const all = tabs.flat().concat(right);
  return all.length === panelIds.length && panelIds.every((id) => all.includes(id));
}

export function loadLayout(): Layout {
  const layout = defaultLayout();
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if(validGroups(stored?.tabs, stored?.rightPanels)) {
      layout.tabs = stored.tabs;
      layout.rightPanels = stored.rightPanels;
    }
    const active = layout.tabs.find(([id]) => id === stored?.view);
    layout.view = (active ?? layout.tabs[0])?.[0] ?? null;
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
