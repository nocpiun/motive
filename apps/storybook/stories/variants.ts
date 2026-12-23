import { type ButtonOptions, createElement } from "@motive/ui";

import { type PreviewResource, usePreview } from "./preview";

import "./variants.css";

export const buttonVariants: ButtonOptions["variant"][] = ["primary", "secondary", "success", "danger"];
export const controlStates = { 可操作: {}, 只读: { readOnly: true }, 禁用: { disabled: true } };

// The comparison has fixed examples. The individual stories retain their editable Controls.
export const variantParameters = { controls: { disable: true } };

export function useVariants<const Row extends string, Column>(
	rows: readonly Row[],
	columns: Record<string, Column>,
	create: (host: HTMLElement, row: Row, column: Column) => PreviewResource | PreviewResource[]
) {
	return usePreview((host) => {
		const table = createElement("table", host);
		table.className = "variant-table";
		const header = table.createTHead().insertRow();
		for(const label of ["变体", ...Object.keys(columns)]) {
			const heading = createElement("th", header);
			heading.scope = "col";
			heading.textContent = label;
		}

		const body = table.createTBody();
		return rows.flatMap((name) => {
			const row = body.insertRow();
			const heading = createElement("th", row);
			heading.scope = "row";
			heading.textContent = name;
			return Object.entries(columns).flatMap(([label, options]) => {
				const cell = row.insertCell();
				cell.dataset.label = label;
				return create(cell, name, options);
			});
		});
	});
}
