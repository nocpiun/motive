import type { PanelGroups, PanelId, Sidebar } from "./layout";

export interface PanelSource {
  id: PanelId
  tab: boolean
}

export interface PanelTarget {
  side: Sidebar
  tab?: boolean
  /** Insertion point before removing the source. Omit to append. */
  index?: number
}

function sameTabs(a: PanelId[][], b: PanelId[][]) {
  return a.length === b.length && a.every((group, i) => (
    group.length === b[i].length && group.every((id, j) => id === b[i][j])
  ));
}

export function samePanels(a: PanelGroups, b: PanelGroups) {
  return sameTabs(a.tabs, b.tabs) && sameTabs(a.rightTabs, b.rightTabs);
}

function copyGroups(tabs: PanelId[][], view: PanelId | null) {
  const groups = tabs.map((group) => [...group]);
  const index = groups.findIndex(([id]) => id === view);
  return { groups, index, active: groups[index] };
}

function remaining(side: ReturnType<typeof copyGroups>) {
  const groups = side.groups.filter((group) => group.length);
  const active = side.active?.length ? side.active : groups[side.index] ?? groups.at(-1);
  return { groups, view: active?.[0] ?? null };
}

export function movePanel(
  layout: PanelGroups,
  source: PanelSource,
  target: PanelTarget
): PanelGroups {
  const left = copyGroups(layout.tabs, layout.view);
  const right = copyGroups(layout.rightTabs, layout.rightView);
  const origin = [...left.groups, ...right.groups].find((group) => (
    group.includes(source.id)
  ));
  if(!origin || (source.tab && origin[0] !== source.id)) return layout;

  // A tab carries its whole stack. A title moves just that panel.
  const from = origin.indexOf(source.id);
  const moving = origin.splice(from, source.tab ? origin.length : 1);
  const side = target.side === "left" ? left : right;

  if(target.tab || !side.active) {
    side.groups.splice(target.index ?? side.groups.length, 0, moving);
    side.active = moving;
  } else {
    let index = target.index ?? side.active.length;
    if(target.index !== undefined && origin === side.active && from < index) {
      index = Math.max(from, index - moving.length);
    }
    side.active.splice(index, 0, ...moving);
  }

  const primary = remaining(left);
  const secondary = remaining(right);
  return {
    tabs: primary.groups,
    view: primary.view,
    rightTabs: secondary.groups,
    rightView: secondary.view
  };
}
