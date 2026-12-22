import test from "node:test";
import assert from "node:assert/strict";
import { modes, initial, parseProfile, check } from "../src/lab.js";
import { fft, processPixels } from "../src/process.js";
import { snap, analyze } from "../src/brief.js";
function example(n) {
  const data = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++)
    data.set([i % 211, (i * 31) % 256, (i % 17) * 15, 255], 4 * i);
  return { data, width: n, height: n };
}
for (const mode of Object.keys(modes))
  test(mode + " profile round trip and seeded output", () => {
    const settings = initial(mode),
      profile = { version: 1, mode, settings };
    assert.deepEqual(
      parseProfile(mode, JSON.parse(JSON.stringify(profile))),
      settings,
    );
    assert.throws(() =>
      parseProfile(mode, { ...profile, settings: { ...settings, mix: 2 } }),
    );
    assert.throws(() =>
      parseProfile(mode, { ...profile, settings: { ...settings, extra: 1 } }),
    );
    assert.throws(() => parseProfile(mode, { ...profile, mode: "invalid" }));
    const n = mode === "spectrum" ? 256 : 64;
    const run = () =>
      processPixels(mode, settings, example(n), [example(n).data.reverse()])
        .data;
    const out = run();
    assert.deepEqual(out, run());
    assert.ok(out.some((v, i) => i % 4 !== 3 && v !== 0));
  });
test("FFT reverses both axes and full band preserves RGB", () => {
  const a = new Float64Array(64).fill(0),
    b = a.slice();
  a[9] = 1;
  fft(a, b, 8, -1);
  fft(a, b, 8, 1);
  for (let i = 0; i < a.length; i++)
    assert.ok(Math.abs(a[i] / 64 - +(i === 9)) < 1e-10);
  const img = example(256);
  assert.deepEqual(
    processPixels(
      "spectrum",
      { ...initial("spectrum"), low: 0, high: 182, gain: 100 },
      img,
    ),
    example(256),
  );
});
test("hybrid suppresses constant detail", () => {
  const a = example(64),
    base = example(64);
  a.data.fill(90);
  base.data.fill(90);
  assert.deepEqual(
    processPixels("hybrid", initial("hybrid"), a, [
      new Uint8ClampedArray(a.data.length).fill(220),
    ]),
    base,
  );
});
test("lasso converges on a high contrast frame and rejects crossing points", () => {
  const a = example(100);
  a.data.fill(0);
  for (let y = 20; y < 80; y++)
    a.data.fill(255, (y * 100 + 20) * 4, (y * 100 + 80) * 4);
  const q = initial("portal");
  q.points = snap(
    a,
    [
      [0.24, 0.24],
      [0.76, 0.24],
      [0.76, 0.76],
      [0.24, 0.76],
    ],
    8,
  );
  check("portal", q);
  q.points
    .flat()
    .forEach((v, i) =>
      assert.ok(Math.abs(v - initial("portal").points.flat()[i]) < 0.035),
    );
  q.points.reverse();
  assert.throws(() => check("portal", q));
  assert.equal(
    analyze(a).histogram.reduce((a, b) => a + b),
    10000,
  );
});
