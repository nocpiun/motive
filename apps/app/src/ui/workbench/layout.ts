const storageKey = "motive:workbench-layout:v1";

export const sizes = {
  left: 240,
  right: 300,
  scene: 260,
  library: 220,
  snapshots: 160,
  properties: 320,
  observation: 184,
  templates: 220,
  controls: 100
};

export const panelIds = [
  "scene",
  "library",
  "snapshots",
  "properties",
  "observation",
  "templates"
] as const;
export type PanelId = typeof panelIds[number];
export type Sidebar = "left" | "right";

export interface PanelGroups {
  /** The first panel supplies its tab's icon and label. */
  tabs: PanelId[][]
  view: PanelId | null
  rightTabs: PanelId[][]
  rightView: PanelId | null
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
    rightTabs: [["properties", "observation"], ["templates"]],
    rightView: "properties"
  };
}

function validGroups(left: unknown, right: unknown) {
  if(!Array.isArray(left) || !Array.isArray(right)) return false;
  const groups = [...left, ...right];
  if(groups.some((group) => !Array.isArray(group) || !group.length)) return false;

  const all = groups.flat();
  return all.length === panelIds.length && panelIds.every((id) => all.includes(id));
}

function activeTab(tabs: PanelId[][], current: unknown) {
  const active = tabs.find(([id]) => id === current);
  return (active ?? tabs[0])?.[0] ?? null;
}

export function loadLayout(): Layout {
  const layout = defaultLayout();
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));

    // Earlier layouts stored a single stack on the right.
    let right = stored?.rightTabs;
    if(!right && Array.isArray(stored?.rightPanels)) {
      right = stored.rightPanels.length ? [stored.rightPanels] : [];
      right.push(["templates"]);
    }
    if(validGroups(stored?.tabs, right)) {
      layout.tabs = stored.tabs;
      layout.rightTabs = right;
    }
    layout.view = activeTab(layout.tabs, stored?.view);
    layout.rightView = activeTab(layout.rightTabs, stored?.rightView);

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
