/** Avoid displaying negative zero for components just below the display precision. */
export function formatMeasurement(value: number) {
  return Math.abs(value) < .0005 ? "0.000" : value.toFixed(3);
}
