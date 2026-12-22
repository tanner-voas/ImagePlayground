import { ordered } from "./layout.js";
const copy = structuredClone;
const LIMIT = 100;
const history = () => ({ undo: [], redo: [] });
export function createProject(id, name, source) {
  return {
    schemaVersion: 1,
    id,
    name,
    source,
    revision: 0,
    order: [],
    layers: {},
    global: history(),
    results: [],
  };
}
function record(h, before, after) {
  h.undo.push({ before: copy(before), after: copy(after) });
  if (h.undo.length > LIMIT) h.undo.shift();
  h.redo = [];
}
function structure(p) {
  return {
    order: [...p.order],
    flags: Object.fromEntries(
      Object.entries(p.layers).map(([id, l]) => [
        id,
        { enabled: l.enabled, name: l.name },
      ]),
    ),
  };
}
function restore(p, s) {
  p.order = ordered(p, s.order);
  for (const [id, f] of Object.entries(s.flags)) Object.assign(p.layers[id], f);
}
export function structural(p, fn) {
  const before = structure(p);
  fn(p);
  p.order = ordered(p, p.order);
  const after = structure(p);
  if (JSON.stringify(before) === JSON.stringify(after)) return false;
  record(p.global, before, after);
  p.revision++;
  return true;
}
export function add(p, id, toy, params, index = p.order.length) {
  if (p.layers[id]) throw Error("Duplicate layer ID");
  structural(p, () => {
    p.layers[id] = {
      id,
      toy,
      version: 1,
      name: toy,
      enabled: true,
      params: copy(params),
      history: history(),
    };
    p.order.splice(index, 0, id);
  });
}
export function parameters(p, id, params) {
  const l = p.layers[id];
  if (!p.order.includes(id)) throw Error("Inactive layer");
  if (JSON.stringify(l.params) === JSON.stringify(params)) return;
  record(l.history, l.params, params);
  l.params = copy(params);
  p.revision++;
}
export function step(p, id, direction) {
  if (!["undo", "redo"].includes(direction)) throw Error("Invalid direction");
  const l = id ? p.layers[id] : null;
  if (id && !p.order.includes(id)) throw Error("Inactive layer");
  const h = l ? l.history : p.global;
  const entry = h[direction].pop();
  if (!entry) return false;
  const state = entry[direction === "undo" ? "before" : "after"];
  if (l) l.params = copy(state);
  else restore(p, state);
  h[direction === "undo" ? "redo" : "undo"].push(entry);
  p.revision++;
  return true;
}
export function plan(p, target = null) {
  if (target === "source") return [];
  const end = target === null ? p.order.length : p.order.indexOf(target) + 1;
  if (target !== null && !end) throw Error("Unknown output");
  return p.order
    .slice(0, end)
    .map((id) => p.layers[id])
    .filter((l) => l.enabled);
}
