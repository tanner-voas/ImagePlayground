const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const dist = (a, b) => Math.hypot(...sub(a, b));
function intersection([a, b], [c, d]) {
  const u = sub(b, a),
    v = sub(d, c),
    t = cross(sub(c, a), v) / cross(u, v);
  if (!Number.isFinite(t) || Math.abs(t) > 20)
    throw Error("Move the crossing guide closer to the corner.");
  return [a[0] + t * u[0], a[1] + t * u[1]];
}
function far(line, o) {
  return dist(line[0], o) > dist(line[1], o) ? line[0] : line[1];
}
export function corners(points, aspect = 1) {
  if (
    !Array.isArray(points) ||
    ![4, 6].includes(points.length) ||
    points.some(
      (a) =>
        !Array.isArray(a) ||
        a.length !== 2 ||
        a.some((x) => !Number.isFinite(x) || x < 0 || x > 1),
    )
  )
    throw Error("Tap two endpoints for each of two or three lines.");
  const x = [],
    y = [];
  for (let i = 0; i < points.length; i += 2) {
    const a = points[i],
      b = points[i + 1],
      u = sub(b, a);
    if (dist(a, b) < 0.025) throw Error("Draw longer guides.");
    const horizontal = Math.abs(u[0]) * aspect >= Math.abs(u[1]);
    (horizontal ? x : y).push(u[horizontal ? 0 : 1] > 0 ? [a, b] : [b, a]);
  }
  let q;
  if (x.length === 1 && y.length === 1) {
    const o = intersection(x[0], y[0]),
      a = far(x[0], o),
      b = far(y[0], o);
    const c = [a[0] + b[0] - o[0], a[1] + b[1] - o[1]];
    q = a[0] > o[0] ? [o, a, b, c] : [a, o, c, b];
    if (b[1] < o[1]) q = [q[2], q[3], q[0], q[1]];
    q = [q[0], q[1], q[3], q[2]];
  } else {
    const vertical = y.length === 2,
      lines = vertical ? y : x,
      other = (vertical ? x : y)[0];
    if (lines.length !== 2)
      throw Error("Use two opposite sides and one crossing side.");
    const k = vertical ? 0 : 1;
    lines.sort((a, b) => a[0][k] + a[1][k] - b[0][k] - b[1][k]);
    const [a, b] = lines.map((line) => {
      if (!other) return line;
      const o = intersection(line, other),
        f = far(line, o);
      return o[1 - k] < f[1 - k] ? [o, f] : [f, o];
    });
    q = vertical ? [a[0], b[0], b[1], a[1]] : [a[0], a[1], b[1], b[0]];
  }
  for (let i = 0; i < 4; i++) {
    const a = q[i],
      b = q[(i + 1) % 4],
      c = q[(i + 2) % 4];
    if (
      cross(sub(b, a), sub(c, b)) < 0.001 ||
      a.some((v) => v < -0.75 || v > 1.75)
    )
      throw Error("Guides overlap or cross. Mark distinct sides of a box.");
  }
  return q;
}
// Map destination unit square into source coordinates.
export function matrix([a, b, c, d]) {
  const u = sub(b, c),
    v = sub(d, c),
    s = sub(sub(a, b), sub(d, c));
  const g = cross(s, v) / cross(u, v),
    h = cross(u, s) / cross(u, v);
  return [
    b[0] * (1 + g) - a[0],
    d[0] * (1 + h) - a[0],
    a[0],
    b[1] * (1 + g) - a[1],
    d[1] * (1 + h) - a[1],
    a[1],
    g,
    h,
    1,
  ];
}
export function warp(ctx, input, id, p) {
  const w = input.width,
    h = input.height,
    src = input.getContext("2d").getImageData(0, 0, w, h).data;
  const W = ctx.canvas.width,
    H = ctx.canvas.height,
    img = ctx.createImageData(W, H),
    out = img.data;
  const M =
    id === "guided" ? matrix(guideBox(p.points, p.aspect, p.expand)) : null;
  const R = Math.min(w, h) / 2;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let X = x,
        Y = y;
      if (M) {
        const u = (x + 0.5) / W,
          v = (y + 0.5) / H,
          z = M[6] * u + M[7] * v + 1;
        X = (w * (M[0] * u + M[1] * v + M[2])) / z - 0.5;
        Y = (h * (M[3] * u + M[4] * v + M[5])) / z - 0.5;
      } else {
        const dx = (x + 0.5 - w / 2) / R,
          dy = (y + 0.5 - h / 2) / R,
          r = dx * dx + dy * dy;
        if (id === "lens") {
          const f = (1 + p.amount * r) / p.zoom;
          X = w / 2 + R * dx * f - 0.5;
          Y = h / 2 + R * dy * f - 0.5;
        }
        if (id === "skew") {
          X -= dy * R * p.horizontal;
          Y -= dx * R * p.vertical;
        }
        if (id === "twirl") {
          const t =
            ((p.angle * Math.PI) / 180) *
            Math.max(0, 1 - Math.sqrt(r) / p.radius) ** 2;
          X = w / 2 + R * (dx * Math.cos(t) - dy * Math.sin(t)) - 0.5;
          Y = h / 2 + R * (dy * Math.cos(t) + dx * Math.sin(t)) - 0.5;
        }
      }
      if (X < -0.5 || X > w - 0.5 || Y < -0.5 || Y > h - 0.5) continue;
      X = Math.min(w - 1, Math.max(0, X));
      Y = Math.min(h - 1, Math.max(0, Y));
      const a = Math.floor(X),
        b = Math.floor(Y),
        i = 4 * (b * w + a),
        j = i + (a < w - 1 ? 4 : 0),
        step = b < h - 1 ? w * 4 : 0,
        fx = X - a,
        fy = Y - b;
      for (let k = 0; k < 4; k++)
        out[4 * (y * W + x) + k] =
          (1 - fy) * ((1 - fx) * src[i + k] + fx * src[j + k]) +
          fy * ((1 - fx) * src[i + step + k] + fx * src[j + step + k]);
    }
  ctx.putImageData(img, 0, 0);
}

// Largest uniform enlargement about the mean of the four vertices.
export function guideBox(points, aspect, expand) {
  const box = corners(points, aspect);
  if (!expand) return box;
  const center = [0, 1].map((k) => box.reduce((s, v) => s + v[k] / 4, 0));
  if (center.some((x) => x <= 0 || x >= 1))
    throw Error("Move the guides inside the image.");
  let factor = Infinity;
  for (const v of box)
    for (let k = 0; k < 2; k++) {
      const delta = v[k] - center[k];
      if (delta)
        factor = Math.min(factor, ((delta > 0 ? 1 : 0) - center[k]) / delta);
    }
  return box.map((v) =>
    v.map((x, k) =>
      Math.min(1, Math.max(0, center[k] + factor * (x - center[k]))),
    ),
  );
}
