import { fit } from "./layout.js";
import { warp } from "./geometry.js";
import { extra } from "./toys.js";
import { effect } from "./effects.js";
import { convolve } from "./kernel.js";
import { plan } from "./project.js";
import { validate } from "./toys.js";
function canvas(w, h) {
  if (w * h > 40000000) throw Error("Output exceeds pixel budget");
  const c =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(1, 1)
      : document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
export function transform(input, layer, scale = 1) {
  const p =
      layer.toy === "crop"
        ? fit("crop", layer.params, input.width / input.height)
        : layer.params,
    id = layer.toy;
  validate(id, p);
  let w = input.width,
    h = input.height,
    c = canvas(w, h),
    ctx = c.getContext("2d");
  if (["guided", "lens", "skew", "twirl"].includes(id)) {
    if (id === "guided" && p.square) {
      const side = Math.min(w, h);
      c.width = side;
      c.height = side;
    }
    warp(ctx, input, id, p);
    return c;
  }
  if (id === "crop") {
    c = canvas(w * p.width, h * p.height);
    c.getContext("2d").drawImage(
      input,
      w * p.x,
      h * p.y,
      w * p.width,
      h * p.height,
      0,
      0,
      c.width,
      c.height,
    );
    return c;
  }
  if (id === "resize") {
    c = canvas(p.width * scale, p.height * scale);
    c.getContext("2d").drawImage(input, 0, 0, c.width, c.height);
    return c;
  }
  if (id === "rotate") {
    const a = (p.angle * Math.PI) / 180;
    c = canvas(
      Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)),
      Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)),
    );
    ctx = c.getContext("2d");
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(a);
    ctx.drawImage(input, -w / 2, -h / 2);
    return c;
  }
  if (id === "flip") {
    ctx.translate(p.horizontal ? w : 0, p.vertical ? h : 0);
    ctx.scale(p.horizontal ? -1 : 1, p.vertical ? -1 : 1);
  }
  if (id === "pixelate") {
    const s = Math.max(1, p.size * scale),
      small = canvas(Math.ceil(w / s), Math.ceil(h / s));
    small.getContext("2d").drawImage(input, 0, 0, small.width, small.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, w, h);
    return c;
  }
  ctx.drawImage(input, 0, 0);
  if (id === "flip") return c;
  if (id === "gaussian-blur") {
    if (p.radius <= 0) return c;
    if ("filter" in ctx) {
      ctx.clearRect(0, 0, w, h);
      ctx.filter = `blur(${p.radius * scale}px)`;
      ctx.drawImage(input, 0, 0);
      return c;
    }
    const image = ctx.getImageData(0, 0, w, h);
    boxBlur(image, Math.max(1, Math.round(p.radius * scale)));
    ctx.putImageData(image, 0, 0);
    return c;
  }
  const data = ctx.getImageData(0, 0, w, h),
    d = data.data;
  if (Object.hasOwn(extra, id)) {
    effect(id, d, w, h, p, scale);
    ctx.putImageData(data, 0, 0);
    return c;
  }
  if (id === "kernel") {
    convolve(d, w, h, p);
    ctx.putImageData(data, 0, 0);
    return c;
  }
  const src = new Uint8ClampedArray(d);
  const a = (p.angle * Math.PI) / 180 || 0,
    co = Math.cos(a),
    si = Math.sin(a);
  const hue = [
    [
      0.213 + 0.787 * co - 0.213 * si,
      0.715 - 0.715 * co - 0.715 * si,
      0.072 - 0.072 * co + 0.928 * si,
    ],
    [
      0.213 - 0.213 * co + 0.143 * si,
      0.715 + 0.285 * co + 0.14 * si,
      0.072 - 0.072 * co - 0.283 * si,
    ],
    [
      0.213 - 0.213 * co - 0.787 * si,
      0.715 - 0.715 * co + 0.715 * si,
      0.072 + 0.928 * co + 0.072 * si,
    ],
  ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        r = src[i],
        g = src[i + 1],
        b = src[i + 2],
        l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      for (let k = 0; k < 3; k++) {
        let v = src[i + k];
        switch (id) {
          case "brightness":
            v *= p.amount;
            break;
          case "contrast":
            v = (v - 128) * p.amount + 128;
            break;
          case "saturation":
            v = l + (v - l) * p.amount;
            break;
          case "hue-shift": {
            v = hue[k][0] * r + hue[k][1] * g + hue[k][2] * b;
            break;
          }
          case "vignette":
            v *=
              1 -
              p.amount *
                Math.min(
                  1,
                  Math.max(
                    0,
                    (Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)) -
                      p.radius) /
                      p.softness,
                  ),
                );
            break;
          case "sharpen": {
            let sum = 0;
            for (const [dx, dy] of [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ])
              sum +=
                src[
                  (Math.max(0, Math.min(h - 1, y + dy)) * w +
                    Math.max(0, Math.min(w - 1, x + dx))) *
                    4 +
                    k
                ];
            v += p.strength * (v - sum / 4);
            break;
          }
        }
        d[i + k] = v;
      }
    }
  ctx.putImageData(data, 0, 0);
  return c;
}
export function previewScale(width, height, layers, max) {
  let w = width,
    h = height,
    extent = Math.max(w, h);
  for (const l of layers) {
    const p = l.params;
    if (l.toy === "crop") {
      w = Math.max(1, w * p.width);
      h = Math.max(1, h * p.height);
    }
    if (l.toy === "resize") {
      w = p.width;
      h = p.height;
    }
    if (l.toy === "rotate") {
      const a = (p.angle * Math.PI) / 180;
      [w, h] = [
        Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)),
        Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)),
      ];
    }
    extent = Math.max(extent, w, h);
  }
  return Math.min(1, max / extent);
}
export async function render(blob, project, target = null, max = 1024) {
  const bitmap = await createImageBitmap(blob);
  try {
    const layers = plan(project, target),
      scale = previewScale(bitmap.width, bitmap.height, layers, max);
    let frame = canvas(bitmap.width * scale, bitmap.height * scale);
    frame.getContext("2d").drawImage(bitmap, 0, 0, frame.width, frame.height);
    for (const layer of layers) {
      const next = modes[layer.toy]
        ? await laboratory(frame, layer, project.media)
        : transform(frame, layer, scale);
      const mix = layer.params.mix ?? 1;
      if (
        mix < 1 &&
        next.width === frame.width &&
        next.height === frame.height
      ) {
        const ctx = next.getContext("2d"),
          a = ctx.getImageData(0, 0, next.width, next.height),
          b = frame
            .getContext("2d")
            .getImageData(0, 0, next.width, next.height);
        for (let i = 0; i < a.data.length; i++)
          a.data[i] = mix * a.data[i] + (1 - mix) * b.data[i];
        ctx.putImageData(a, 0, 0);
      }
      frame.width = frame.height = 1;
      frame = next;
    }
    return frame;
  } finally {
    bitmap.close();
  }
}
// Three separable box passes approximate a Gaussian when Canvas filter is unavailable.
function boxBlur(image, radius) {
  const { width: w, height: h, data: d } = image,
    b = new Uint8ClampedArray(d.length);
  for (let i = 0; i < d.length; i += 4)
    for (let k = 0; k < 3; k++) d[i + k] *= d[i + 3] / 255;
  for (let pass = 0; pass < 3; pass++)
    for (const horizontal of [true, false]) {
      const lines = horizontal ? h : w,
        len = horizontal ? w : h,
        at = (line, x, k) =>
          horizontal ? (line * w + x) * 4 + k : (x * w + line) * 4 + k;
      for (let line = 0; line < lines; line++)
        for (let k = 0; k < 4; k++) {
          let sum = 0;
          const get = (x) => d[at(line, Math.max(0, Math.min(len - 1, x)), k)];
          for (let x = -radius; x <= radius; x++) sum += get(x);
          for (let x = 0; x < len; x++) {
            b[at(line, x, k)] = sum / (2 * radius + 1);
            sum += get(x + radius + 1) - get(x - radius);
          }
        }
      d.set(b);
    }
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3]) for (let k = 0; k < 3; k++) d[i + k] *= 255 / d[i + 3];
}

import { modes } from "./lab.js";
import { processPixels } from "./process.js";
async function laboratory(frame, { toy: k, params: p }, media) {
  validate(k, p);
  const limit =
    {
      fluid: 320,
      genes: 384,
      colony: 320,
      rebuild: 192,
      tiles: 1280,
      clusters: 384,
      portal: 1600,
    }[k] || 768;
  const s = limit / Math.max(frame.width, frame.height);
  const work =
    k === "spectrum"
      ? canvas(256, 256)
      : canvas(frame.width * s, frame.height * s);
  const { width: w, height: h } = work,
    ctx = work.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(frame, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h),
    refs = [];
  for (const id of p.inputs || []) {
    const bitmap = await createImageBitmap(media[id]);
    try {
      const c = k === "tiles" ? canvas(64, 64) : work,
        x = c.getContext("2d"),
        z = (p.zoom ?? 100) / 100;
      x.clearRect(0, 0, c.width, c.height);
      x.drawImage(bitmap, 0, 0, c.width, c.height);
      if (k === "hybrid" && (z !== 1 || p.offsetX || p.offsetY)) {
        const src = x.getImageData(0, 0, w, h),
          aligned = x.createImageData(w, h);
        const sample = (v, n, offset) =>
          Math.max(
            0,
            Math.min(
              n - 1,
              Math.round((v - n * (0.5 + offset / 100)) / z + n / 2),
            ),
          );
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const a =
              4 * (sample(i, w, p.offsetX) + w * sample(j, h, p.offsetY));
            for (let t = 0; t < 4; t++)
              aligned.data[4 * (j * w + i) + t] = src.data[a + t];
          }
        refs.push(aligned.data);
        continue;
      }
      refs.push(x.getImageData(0, 0, c.width, c.height).data);
    } finally {
      bitmap.close();
    }
  }
  ctx.putImageData(processPixels(k, p, image, refs), 0, 0);
  const out = canvas(frame.width, frame.height),
    x = out.getContext("2d");
  x.imageSmoothingEnabled = !["genes", "colony", "rebuild"].includes(k);
  x.drawImage(work, 0, 0, out.width, out.height);
  return out;
}
