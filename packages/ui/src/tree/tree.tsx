import { ChevronDown, createElement as createLucide, type IconNode } from "lucide";

import { Component, type ComponentLike, type IComponent } from "../ui";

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

interface ITree extends IComponent {
  readonly element: HTMLUListElement
}

function icon(node: IconNode) {
  const svg = createLucide(node);
  svg.setAttribute("aria-hidden", "true");
  return svg;
}

function renderItem(item: TreeItem): HTMLLIElement {
  const collapsible = item.children?.length && item.collapsible !== false;
  const element = document.createElement(collapsible ? "summary" : "div");
  element.className = "tree-row";
  if(item.current) element.setAttribute("aria-current", "true");
  if(collapsible) element.append(icon(ChevronDown));
  if(item.icon) element.append(icon(item.icon));
  element.append(item.label);

  const entry = document.createElement("li");
  if(!item.children?.length) {
    entry.append(element);
    return entry;
  }

  const children = <ul>{item.children.map(renderItem)}</ul>;
  if(collapsible) {
    entry.append(
      <details open={item.expanded}>
        {element}
        {children}
      </details>
    );
  } else {
    entry.append(element, children);
  }
  return entry;
}

/** Nested lists with native disclosures, so closing a branch preserves its descendants. */
export class Tree extends Component<HTMLUListElement, TreeOptions> implements ITree {
  public constructor(target: ComponentLike, options: TreeOptions) {
    super(
      <ul className="tree" aria-label={options.ariaLabel}>
        {options.items.map(renderItem)}
      </ul> as HTMLUListElement,
      target,
      options
    );
  }
}
