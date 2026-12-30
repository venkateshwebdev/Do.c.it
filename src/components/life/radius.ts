// Subtle corners for app surfaces and controls. Do not use capsule radii
// (half the control height, percentages, or 999). Native tabs and calendar
// data dots keep their own platform/visual geometry.
export const RADIUS = {
  small: 4,
  icon: 8,
  control: 10,
  card: 16,
  sheet: 20,
} as const;
