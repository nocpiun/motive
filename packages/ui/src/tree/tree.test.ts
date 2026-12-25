import { Folder } from "lucide";
import { afterEach, expect, it } from "vitest";

import { Tree } from "./tree";

let tree: Tree;

afterEach(() => tree?.dispose());

it("renders fixed branches, current labels and leaves without disclosure arrows", () => {
  tree = new Tree(document.body, {
    ariaLabel: "Files",
    items: [{
      label: "Workspace",
      icon: Folder,
      current: true,
      collapsible: false,
      children: [{ label: "Empty", children: [] }, { label: "Notes" }]
    }]
  });
  const root = tree.element;
  expect(root.getAttribute("aria-label")).toBe("Files");
  expect(root.querySelector("[aria-current=true]").textContent).toBe("Workspace");
  expect(root.querySelector("svg").getAttribute("aria-hidden")).toBe("true");
  expect(root.querySelectorAll("ul > li")).toHaveLength(3);
  expect(root.querySelector("summary")).toBeNull();
  tree.dispose();
  expect(root.isConnected).toBe(false);
});

it("preserves nested disclosure states independently of sibling branches", () => {
  tree = new Tree(document.body, {
    ariaLabel: "Groups",
    items: [
      {
        label: "Parent",
        expanded: true,
        children: [{ label: "Child", icon: Folder, children: [{ label: "Leaf" }] }]
      },
      { label: "Sibling", expanded: false, children: [{ label: "Other" }] }
    ]
  });
  const [parent, child, sibling] = tree.element.querySelectorAll("details");
  expect(parent.open).toBe(true);
  expect(child.open).toBe(false);
  expect(sibling.open).toBe(false);
  child.querySelector("summary").click();
  expect(child.open).toBe(true);
  parent.querySelector("summary").click();
  expect(parent.open).toBe(false);
  parent.querySelector("summary").click();
  expect(parent.open).toBe(true);
  expect(child.open).toBe(true);
  expect(sibling.open).toBe(false);
});

it("accepts an empty list", () => {
  tree = new Tree(document.body, { ariaLabel: "Empty", items: [] });
  expect(tree.element.childElementCount).toBe(0);
});
