const clamp = (x) => Math.min(255, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * t;
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function effect(id, d, w, h, p, scale = 1) {
  const spatial = [
    "sobel",
    "median",
    "dilate",
    "erode",
    "unsharp",
    "rgbshift",
    "relief",
    "bilateral",
  ].includes(id);
  const src = spatial ? d.slice() : d;
  const at = (x, y) =>
    4 * (Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x)));
  const lum = (i) =>
    0.2126 * src[i] + 0.7152 * src[i + 1] + 0.0722 * src[i + 2];
  const radius = Math.max(1, Math.round((p.radius || 1) * scale));
  const buf = new Uint8Array(9);
  const gain = 2 ** (p.stops || 0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x),
        l = lum(i),
        t = l / 255;
      let common = 0;
      if (id === "sobel") {
        const a = lum(at(x - 1, y - 1)),
          b = lum(at(x, y - 1)),
          c = lum(at(x + 1, y - 1)),
          e = lum(at(x - 1, y)),
          f = lum(at(x + 1, y)),
          g = lum(at(x - 1, y + 1)),
          j = lum(at(x, y + 1)),
          m = lum(at(x + 1, y + 1));
        common =
          Math.max(
            0,
            Math.hypot(
              c + 2 * f + m - a - 2 * e - g,
              g + 2 * j + m - a - 2 * b - c,
            ) /
              4 -
              p.cutoff,
          ) * p.gain;
      }
      if (id === "grain") {
        let z = Math.imul(i + 1, 1597334677) ^ Math.imul(p.seed, 3812015801);
        z = Math.imul(z ^ (z >>> 16), 2246822507);
        common = ((z >>> 0) / 4294967296 - 0.5) * 2 * p.amount;
      }
      for (let k = 0; k < 3; k++) {
        const v = src[i + k];
        let out = v;
        switch (id) {
          case "exposure":
            out = v * gain;
            break;
          case "gamma":
            out = 255 * (v / 255) ** (1 / p.gamma);
            break;
          case "balance":
            out = v + (k === 1 ? p.tint : (1 - k) * p.warmth);
            break;
          case "levels":
            out =
              (255 * clamp((255 * (v - p.black)) / (p.white - p.black))) / 255;
            break;
          case "tones":
            out = v + p.shadows * (1 - t) ** 2 + p.lights * t * t;
            break;
          case "vibrance":
            out =
              v +
              (v - l) *
                p.amount *
                (1 -
                  (Math.max(src[i], src[i + 1], src[i + 2]) -
                    Math.min(src[i], src[i + 1], src[i + 2])) /
                    255);
            break;
          case "mono":
            out = mix(v, l, p.amount);
            break;
          case "sepia":
            out = mix(v, l * [1.2, 1.02, 0.78][k], p.amount);
            break;
          case "invert":
            out = mix(v, 255 - v, p.amount);
            break;
          case "solar":
            out = v >= p.cutoff ? 255 - v : v;
            break;
          case "poster":
            out = (Math.round((v * (p.steps - 1)) / 255) * 255) / (p.steps - 1);
            break;
          case "threshold":
            out = l >= p.cutoff ? 255 : 0;
            break;
          case "dither":
            out =
              l + ((bayer[(y % 4) * 4 + (x % 4)] - 7.5) * p.spread) / 16 >=
              p.cutoff
                ? 255
                : 0;
            break;
          case "grain":
            out = v + common;
            break;
          case "rgbshift":
            out = src[at(x + (k - 1) * Math.round(p.offset * scale), y) + k];
            break;
          case "sobel":
            {
              let edge = mix(
                clamp(common),
                common > 0 ? 255 : 0,
                p.hardness ?? 0,
              );
              if (p.reverse) edge = 255 - edge;
              out = mix(edge, v * (1 - edge / 255), p.overlay ?? 0);
            }
            break;
          case "relief":
            out = 128 + (v - src[at(x - radius, y - radius) + k]) * p.depth;
            break;
          case "median":
          case "erode":
          case "dilate":
          case "unsharp":
          case "bilateral": {
            let n = 0,
              sum = 0,
              total = 0;
            for (let dy = -1; dy <= 1; dy++)
              for (let dx = -1; dx <= 1; dx++) {
                const j = at(x + dx * radius, y + dy * radius),
                  u = src[j + k];
                buf[n++] = u;
                let weight = (dx ? 1 : 2) * (dy ? 1 : 2);
                if (id === "bilateral")
                  weight *= Math.exp(-0.5 * ((lum(j) - l) / p.range) ** 2);
                sum += weight * u;
                total += weight;
              }
            if (id === "unsharp") out = v + (v - sum / total) * p.amount;
            else if (id === "bilateral") out = mix(v, sum / total, p.amount);
            else
              out = mix(
                v,
                buf.sort()[id === "median" ? 4 : id === "erode" ? 0 : 8],
                p.amount,
              );
            break;
          }
        }
        d[i + k] = clamp(out);
      }
    }
}
