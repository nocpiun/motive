import { Menu } from "lucide";

import { type ComponentLike, type IModal, Modal } from "@motive/ui";

interface TestModalData {
  num?: number
}

interface ITestModal extends IModal<TestModalData> {
  data: TestModalData

  changeTitle(): void
}

/**
 * A modal dialog for testing. Only used in test environment.
 */
export class TestModal extends Modal<TestModalData> implements ITestModal {
  public data: TestModalData;

  public constructor(target: ComponentLike) {
    if(import.meta.env.MODE !== "test") {
      throw new Error("TestModal can only be used in test environment.");
    }

    super(target, {
      id: "test",
      title: "Test Modal",
      icon: Menu,
      width: 300,
      height: 200
    });

    // Footer Actions

    this._addFooterButton("test-btn-1", { text: "Test Footer Button 1" });
    this._addFooterButton("test-btn-2", { text: "Test Footer Button 2" }, "left");

    // Modal Lifecycle

    this._register(this.onShow((data) => {
      this.data = data;
    }));
  }

  public changeTitle(): void {
    this._setTitle("Changed Test Modal");
  }
}
