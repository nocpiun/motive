import type { IComponent } from "@motive/ui";

import { useEffect } from "storybook/preview-api";

export type PreviewResource = Pick<IComponent, "dispose">;

// The HTML renderer replaces the DOM on args changes. Release global listeners as well.
export function usePreview(create: (host: HTMLElement) => PreviewResource[]) {
  const host = document.createElement("div");
  const resources = create(host);
  useEffect(() => () => {
    for(const resource of resources) {
      resource.dispose();
    }
  }, [resources]);
  return host;
}
