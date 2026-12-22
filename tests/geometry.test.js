import test from "node:test";
import assert from "node:assert/strict";
import { corners, matrix } from "../src/geometry.js";
import { validate } from "../src/toys.js";
test("two and three side homographies map all corners", () => {
  for (const pts of [
    [
      [0.1, 0.1],
      [0.8, 0.2],
      [0.2, 0.8],
      [0.9, 0.7],
    ],
    [
      [0.1, 0.1],
      [0.8, 0.2],
      [0.1, 0.1],
      [0.2, 0.8],
    ],
    [
      [0.2, 0.1],
      [0.1, 0.8],
      [0.8, 0.15],
      [0.9, 0.8],
      [0.1, 0.2],
      [0.9, 0.25],
    ],
  ]) {
    const q = corners(pts),
      m = matrix(q);
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ].forEach(([u, v], i) => {
      const z = m[6] * u + m[7] * v + 1;
      for (let j = 0; j < 2; j++)
        assert.ok(
          Math.abs(
            (m[j * 3] * u + m[j * 3 + 1] * v + m[j * 3 + 2]) / z - q[i][j],
          ) < 1e-8,
        );
    });
  }
});
test("reject incomplete, intersecting and duplicate guides", () => {
  for (const pts of [
    [],
    [
      [0, 0],
      [1, 0],
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0],
      [1, 0.4],
      [0, 0.4],
      [1, 0],
    ],
  ])
    assert.throws(() => corners(pts));
});
test("old edge layers remain valid", () =>
  validate("sobel", { gain: 2, cutoff: 5 }));
