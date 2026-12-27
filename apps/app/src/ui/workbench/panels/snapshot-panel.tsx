import { $ } from "@/common/i18n";

export function snapshotPanel() {
  return (
    <section className="wb-panel">
      <h2>{$("workbench.snapshots")}</h2>
      <div className="wb-empty">{$("workbench.no-snapshots")}</div>
    </section>
  ) as HTMLElement;
}
