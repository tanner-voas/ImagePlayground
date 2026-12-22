export const geometry = (k) =>
  [
    "guided",
    "lens",
    "skew",
    "twirl",
    "crop",
    "resize",
    "rotate",
    "flip",
  ].includes(k);
export const boundary = (p) =>
  p.order.filter((id) => geometry(p.layers[id].toy)).length;
export function ordered(p, ids) {
  return [...ids].sort(
    (a, b) =>
      Number(geometry(p.layers[b].toy)) - Number(geometry(p.layers[a].toy)),
  );
}
export function fit(k, p, aspect, key = "width") {
  const q = { ...p },
    crop = k === "crop";
  if (!q.ratio) return q;
  const r = q.ratio / (crop ? aspect : 1);
  if (!Number.isFinite(r) || r <= 0) throw Error("Invalid ratio");
  const max = crop ? 1 : 8192,
    min = crop ? 0.01 : 1;
  let w = key === "height" ? q.height * r : q.width;
  w = Math.min(max, max * r, Math.max(min, min * r, w));
  q.width = crop ? Math.min(1, w) : Math.round(w);
  q.height = crop ? Math.min(1, w / r) : Math.round(w / r);
  if (crop) {
    q.x = Math.min(q.x, 1 - q.width);
    q.y = Math.min(q.y, 1 - q.height);
  }
  return q;
}
export function timeline(p, w, h) {
  const rows = [{ id: "source", w, h, start: 0 }];
  let start = 0;
  for (const id of p.order) {
    const l = p.layers[id],
      k = l.toy,
      a = w / h;
    if (l.enabled) {
      const q = l.params;
      if (k === "crop") {
        const s = fit(k, q, a);
        w *= s.width;
        h *= s.height;
      }
      if (k === "resize") {
        w = q.width;
        h = q.height;
      }
      if (k === "guided" && q.square) w = h = Math.min(w, h);
      if (k === "rotate") {
        const angle = (q.angle * Math.PI) / 180,
          c = Math.abs(Math.cos(angle)),
          s = Math.abs(Math.sin(angle));
        [w, h] = [w * c + h * s, h * c + w * s];
      }
      w = Math.max(1, Math.round(w));
      h = Math.max(1, Math.round(h));
      if (Math.abs(w - a * h) > 0.501 * Math.max(1, a)) start = rows.length;
    }
    rows.push({ id, w, h, start });
  }
  return rows;
}
