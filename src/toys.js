import { checkKernel, presets } from "./kernel.js";
const n = (value, min, max, step = 1) => ({ value, min, max, step });
const a = n(1, 0, 1, 0.01),
  c = n(128, 0, 255),
  r = n(1, 1, 12);
export const extra = {
  exposure: { stops: n(0.5, -4, 4, 0.05) },
  gamma: { gamma: n(1.3, 0.1, 4, 0.05) },
  balance: { warmth: n(20, -100, 100), tint: n(0, -100, 100) },
  levels: { black: n(15, 0, 127), white: n(240, 128, 255) },
  tones: { shadows: n(30, -128, 128), lights: n(-20, -128, 128) },
  vibrance: { amount: n(0.6, -1, 2, 0.05) },
  mono: { amount: a },
  sepia: { amount: a },
  unsharp: { amount: n(1.5, 0, 5, 0.05), radius: r },
  bilateral: { range: n(30, 1, 120), amount: a },
  median: { amount: a },
  grain: { amount: n(24, 0, 100), seed: n(1, 1, 999) },
  sobel: { gain: n(2, 0.1, 10, 0.1), cutoff: n(5, 0, 255) },
  relief: { depth: n(1, 0, 5, 0.1), radius: r },
  erode: { amount: a },
  dilate: { amount: a },
  invert: { amount: a },
  solar: { cutoff: c },
  poster: { steps: n(5, 2, 32) },
  threshold: { cutoff: c },
  dither: { cutoff: c, spread: n(220, 0, 510) },
  rgbshift: { offset: n(8, -80, 80) },
};
export const toys = {
  ...extra,
  kernel: {},
  crop: {
    x: n(0, 0, 0.99, 0.01),
    y: n(0, 0, 0.99, 0.01),
    width: n(1, 0.01, 1, 0.01),
    height: n(1, 0.01, 1, 0.01),
  },
  resize: { width: n(1024, 1, 8192), height: n(768, 1, 8192) },
  rotate: { angle: n(0, -180, 180) },
  flip: { horizontal: n(0, 0, 1), vertical: n(0, 0, 1) },
  brightness: { amount: n(1, 0, 3, 0.01) },
  contrast: { amount: n(1, 0, 3, 0.01) },
  saturation: { amount: n(1, 0, 3, 0.01) },
  "hue-shift": { angle: n(0, -180, 180) },
  "gaussian-blur": { radius: n(0, 0, 40, 0.5) },
  sharpen: { strength: n(0, 0, 2, 0.05) },
  pixelate: { size: n(8, 1, 100) },
  vignette: {
    amount: n(0, 0, 1, 0.01),
    radius: n(0.5, 0, 1, 0.01),
    softness: n(0.5, 0.01, 1, 0.01),
  },
};
export function defaults(id) {
  if (id === "kernel") return structuredClone(presets.Identity);
  return Object.fromEntries(
    Object.entries(toys[id]).map(([k, v]) => [k, v.value]),
  );
}
export function validate(id, p) {
  if (id === "kernel") return checkKernel(p);
  if (!toys[id]) throw Error("Unknown toy");
  for (const [k, s] of Object.entries(toys[id]))
    if (!Number.isFinite(p[k]) || p[k] < s.min || p[k] > s.max)
      throw Error("Invalid " + k);
  if (["poster", "grain", "rgbshift", "relief", "unsharp"].includes(id))
    for (const k of ["steps", "seed", "offset", "radius"])
      if (k in p && !Number.isInteger(p[k]))
        throw Error("Use whole numbers for " + k);
  if (id === "crop" && (p.x + p.width > 1.000001 || p.y + p.height > 1.000001))
    throw Error("Crop exceeds bounds");
}
