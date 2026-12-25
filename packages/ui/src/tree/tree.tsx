import { ChevronDown, createElement as createIcon, type IconNode } from "lucide";

import { Component, type ComponentLike } from "../ui";

import "./tree.css";

export interface TreeItem {
  label: string
  icon?: IconNode
  current?: boolean
  children?: readonly TreeItem[]
  /** Set to false to keep a branch visible without a disclosure arrow. */
  collapsible?: boolean
  /** Initial state for collapsible branches. */
  expanded?: boolean
}

export interface TreeOptions {
  ariaLabel: string
  items: readonly TreeItem[]
}

function icon(node: IconNode) {
  const svg = createIcon(node);
  svg.setAttribute("aria-hidden", "true");
  return svg;
}

function renderItem(item: TreeItem): HTMLLIElement {
  const current = item.current ? "true" : undefined;
  const label = <>{item.icon && icon(item.icon)}{item.label}</>;
  const children = item.children?.length ? <ul>{item.children.map(renderItem)}</ul> : null;
  if(children && item.collapsible !== false) {
    return <li>
      <details open={item.expanded}>
        <summary className="tree-row" aria-current={current}>{icon(ChevronDown)}{label}</summary>
        {children}
      </details>
    </li> as HTMLLIElement;
  }
  return <li>
    <div className="tree-row" aria-current={current}>{label}</div>
    {children}
  </li> as HTMLLIElement;
}

/** Nested lists with native disclosures, so closing a branch preserves its descendants. */
export class Tree extends Component<HTMLUListElement, TreeOptions> {
  public constructor(target: ComponentLike, options: TreeOptions) {
    super(
      <ul className="tree" aria-label={options.ariaLabel}>{options.items.map(renderItem)}</ul> as HTMLUListElement,
      target,
      options
    );
  }
}
