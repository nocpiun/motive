import type { Tool } from "@/simulator/scene/scene-object";

import {
  Box,
  Circle,
  Cuboid,
  Grid2X2,
  type IconNode,
  Radius,
  Shell,
  Slash,
  Spline,
  TriangleRight
} from "lucide";

interface ObjectTool {
  id: Tool
  icon: IconNode
  disabled?: boolean
}

// Order also determines the number shortcuts in the control panel.
export const objectTools: readonly ObjectTool[] = [
  { id: "ball", icon: Circle },
  { id: "block", icon: Box },
  { id: "board", icon: Cuboid, disabled: true },
  { id: "slope", icon: TriangleRight, disabled: true },
  { id: "rope", icon: Spline, disabled: true },
  { id: "pole", icon: Slash, disabled: true },
  { id: "spring", icon: Shell, disabled: true },
  { id: "arc", icon: Radius, disabled: true },
  { id: "fixed", icon: Grid2X2, disabled: true }
];
