import test from "node:test";
import assert from "node:assert/strict";
import { effect } from "../src/effects.js";
import { extra, defaults, toys } from "../src/toys.js";
import { names } from "../src/shell.js";
import { presets } from "../src/kernel.js";
test("filter registry matches UI and includes 21 kernels", () => {
  assert.deepEqual(Object.keys(names).sort(), Object.keys(toys).sort());
  assert.equal(Object.keys(presets).length, 21);
});
for (const k of Object.keys(extra))
  test(k + " preserves alpha and is repeatable", () => {
    const d = Uint8ClampedArray.from({ length: 100 }, (_, i) => (i * 37) % 256),
      b = d.slice();
    for (const a of [d, b]) effect(k, a, 5, 5, defaults(k));
    assert.deepEqual(d, b);
    for (let i = 3; i < 100; i += 4) assert.equal(d[i], (i * 37) % 256);
  });
test("noise and edge filters on impulse", () => {
  for (const [k, want] of [
    ["median", 0],
    ["erode", 0],
    ["dilate", 255],
    ["sobel", 0],
  ]) {
    const d = new Uint8ClampedArray(36);
    d.fill(255, 16, 19);
    effect(k, d, 3, 3, defaults(k));
    assert.equal(d[16], want);
  }
});
