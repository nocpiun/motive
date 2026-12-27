import { $ } from "@/common/i18n";

export function observationPanel() {
  return (
    <section className="wb-panel wb-observation">
      <h2>{$("workbench.observation")}</h2>
      <dl className="wb-content">
        <dt>{$("workbench.position")}</dt>
        <dd>— m</dd>
        <dt>{$("workbench.velocity")}</dt>
        <dd>— m/s</dd>
        <dt>{$("workbench.acceleration")}</dt>
        <dd>— m/s²</dd>
      </dl>
    </section>
  ) as HTMLElement;
}
