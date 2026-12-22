import { checkKernel, presets } from "./kernel.js";
const n = (value, min, max, step = 1) => ({ value, min, max, step });
export const toys = {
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
  if (id === "crop" && (p.x + p.width > 1.000001 || p.y + p.height > 1.000001))
    throw Error("Crop exceeds bounds");
}
