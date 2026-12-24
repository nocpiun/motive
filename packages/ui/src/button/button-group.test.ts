import { describe, expect, it } from "vitest";

import { ButtonGroup } from "./button-group";

describe("button-group-component-tests", () => {
  const group = new ButtonGroup(document.body);
  const groupStyled = new ButtonGroup(document.body, { color: "primary", variant: "outline", size: "small" });
  const groupDisabled = new ButtonGroup(document.body, { disabled: true });

  it("group-add-button", () => {
    const button = group.addButton({ text: "Test1" });

    expect(Array.from(group.element.getElementsByTagName("button")).includes(button.element)).toBeTruthy();
  });

  it("group-add-clickable-button", () => {
    let counter = 0;

    const button = group.addButton({ text: "Test2" }, () => counter++);
    button.element.click();

    expect(counter).toBe(1);
  });

  it("disabled-group-add-button", () => {
    const button = groupDisabled.addButton({ text: "Test3", disabled: false });

    expect(button.disabled).toBeTruthy();
  });

  it("applies group appearance to buttons and switchers", () => {
    const button = groupStyled.addButton({ text: "Test4", color: "danger", variant: "ghost", size: "large" });
    const switcher = groupStyled.addSwitcher({ text: "Wall", defaultValue: true });

    for(const member of [button, switcher]) {
      expect(member.color).toBe("primary");
      expect(member.variant).toBe("outline");
      expect(member.size).toBe("small");
    }
    expect(switcher.value).toBe(true);
  });

  it("preserves individual options when the group does not set them", () => {
    const button = group.addButton({ text: "Delete", color: "danger", size: "large", disabled: true });
    expect(button.color).toBe("danger");
    expect(button.size).toBe("large");
    expect(button.disabled).toBe(true);
  });

  it("button-group-add-event", () => {
    let counter = 0;

    group.onDidAdd(() => {
      counter++;
    });

    group.addButton({ text: "Test5" });
    expect(counter).toBe(1);
  });

  it("button-group-dispose", () => {
    group.dispose();
    groupStyled.dispose();
    groupDisabled.dispose();

    expect(group.element).toBeNull();
    expect(groupStyled.element).toBeNull();
    expect(groupDisabled.element).toBeNull();
  });
});
