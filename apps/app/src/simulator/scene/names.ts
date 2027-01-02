export interface SceneLabels {
  scene: string
  template: string
  builtIn: string
  snapshot: string
  ball: string
  block: string
}

/** Numbering is local to each kind. Skip names already taken by manual renames. */
export function nextName(
  label: string,
  names: ReadonlySet<string>,
  start = 1
) {
  let number = start;
  while(names.has(label + " " + number)) {
    number++;
  }
  return label + " " + number;
}
