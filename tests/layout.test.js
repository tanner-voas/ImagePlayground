import test from "node:test";
import assert from "node:assert/strict";
import { guideBox } from "../src/geometry.js";
import { fit, timeline } from "../src/layout.js";
import { createProject, add, step } from "../src/project.js";
test("expanded box is bounded and touches an edge", () => {
  const pts = [
    [0.2, 0.2],
    [0.3, 0.6],
    [0.7, 0.3],
    [0.8, 0.7],
  ];
  const q = guideBox(pts, 1, true);
  assert.ok(q.flat().every((v) => v >= 0 && v <= 1));
  assert.ok(q.flat().some((v) => v < 1e-9 || v > 1 - 1e-9));
  assert.deepEqual(guideBox(pts, 1, false), [pts[0], pts[2], pts[3], pts[1]]);
});
test("ratio lock follows either dimension and accounts for crop normalization", () => {
  const s = fit("crop", { width: 1, height: 1, x: 0.1, y: 0.2, ratio: 1 }, 2);
  assert.equal(s.width, 0.5);
  assert.equal(s.height, 1);
  assert.equal(s.y, 0);
  assert.equal(
    fit("resize", { height: 900, width: 300, ratio: 16 / 9 }, 1, "height")
      .width,
    1600,
  );
});
test("geometry stays first after redo and comparison starts with latest ratio change", () => {
  const p = createProject("p", "a", "s");
  add(p, "a", "gamma", { gamma: 2 });
  add(p, "b", "crop", { width: 0.5, height: 1, x: 0, y: 0 });
  add(p, "c", "resize", { width: 300, height: 150 });
  step(p, null, "undo");
  step(p, null, "redo");
  assert.deepEqual(p.order, ["b", "c", "a"]);
  assert.equal(timeline(p, 300, 150).at(-1).start, 2);
  p.layers.b.enabled = false;
  assert.equal(timeline(p, 300, 150).at(-1).start, 0);
});
