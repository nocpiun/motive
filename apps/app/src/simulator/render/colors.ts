export interface CanvasColors {
  surface: number
  selection: number
  ink: number
  wall: number
  wood: number
  label: number
}

export const lightColors: CanvasColors = {
  surface: 0xf3f4f6,
  selection: 0x2563eb,
  ink: 0x222222,
  wall: 0xb3b3b3,
  wood: 0xbd6f1c,
  label: 0xffffff
};

export const darkColors: CanvasColors = {
  surface: 0x18181b,
  selection: 0x308aff,
  ink: 0xd5d5d8,
  wall: 0x62626b,
  wood: 0xf59e0b,
  label: 0x09090c
};
