export const PALETTE = ["#f6d34d", "#b8c9f2", "#f5c3e0", "#bfe3c8", "#f4a98b", "#c9b6f0"];

// soft version of an org color, blended into the cream background
export const tint = (color, pct = 38) =>
  `color-mix(in srgb, ${color} ${pct}%, #f8f1e0)`;