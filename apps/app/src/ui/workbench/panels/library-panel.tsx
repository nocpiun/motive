import { createElement as createLucide } from "lucide";

import { $ } from "@/common/i18n";
import { objectTools } from "@/ui/object-tools";

export function libraryPanel() {
  return (
    <section className="wb-panel wb-library">
      <h2>{$("workbench.library")}</h2>
      <div className="wb-content">
        {objectTools.map((tool) => (
          <div className="wb-row" aria-disabled={tool.disabled ? "true" : undefined}>
            {createLucide(tool.icon)}
            {$("obj."+ tool.id)}
          </div>
        ))}
      </div>
    </section>
  ) as HTMLElement;
}
