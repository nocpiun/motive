import type { PanelGroups, PanelId, Sidebar } from "./layout";

export interface PanelSource {
  id: PanelId
  tab: boolean
}

export interface PanelTarget {
  side: Sidebar | "tabs"
  /** Insertion point before removing the source. Omit to append. */
  index?: number
}

export function samePanels(a: PanelGroups, b: PanelGroups) {
  const same = (group: PanelId[], other: PanelId[]) => (
    group.length === other.length && group.every((id, i) => id === other[i])
  );

  return a.tabs.length === b.tabs.length
    && a.tabs.every((group, i) => same(group, b.tabs[i]))
    && same(a.rightPanels, b.rightPanels);
}

export function movePanel(
  layout: PanelGroups,
  source: PanelSource,
  target: PanelTarget
): PanelGroups {
  const tabs = layout.tabs.map((group) => [...group]);
  const rightPanels = [...layout.rightPanels];
  const origin = tabs.find((group) => group.includes(source.id)) ?? rightPanels;
  const activeIndex = tabs.findIndex(([id]) => id === layout.view);
  let active = tabs[activeIndex];

  // A tab carries the whole stack. A title always moves just that panel.
  const from = origin.indexOf(source.id);
  if(from < 0 || (source.tab && (origin === rightPanels || from !== 0))) return layout;

  const moving = origin.splice(from, source.tab ? origin.length : 1);
  if(target.side === "tabs") {
    tabs.splice(target.index ?? tabs.length, 0, moving);
    active = moving;
  } else if(target.side === "left" && !active) {
    tabs.push(moving);
    active = moving;
  } else {
    const destination = target.side === "left" ? active : rightPanels;
    let index = target.index ?? destination.length;
    if(target.index !== undefined && origin === destination && from < index) {
      index = Math.max(from, index - moving.length);
    }
    destination.splice(index, 0, ...moving);
  }

  const remaining = tabs.filter((group) => group.length);
  if(!active?.length) active = remaining[activeIndex] ?? remaining.at(-1);
  return { tabs: remaining, rightPanels, view: active?.[0] ?? null };
}
