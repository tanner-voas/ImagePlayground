import { timeline, ordered, boundary, fit } from "./layout.js";
let size;
function compareOptions() {
  const rows = timeline(p, ...size),
    out = $("output").value;
  const i =
    out === "final" ? rows.length - 1 : rows.findIndex((r) => r.id === out);
  const choices = rows.slice(rows[i].start, i),
    el = $("compare"),
    old = el.value;
  el.replaceChildren(
    option("", "Off"),
    ...choices.map((r) =>
      option(
        r.id,
        r.id === "source"
          ? "Original"
          : p.order.indexOf(r.id) + 1 + ". " + names[p.layers[r.id].toy],
      ),
    ),
  );
  if (choices.some((r) => r.id === old)) el.value = old;
  el.disabled = !choices.length;
  $("axis").hidden = $("split").hidden = !el.value;
  $("secondary").hidden = $("divider").hidden = true;
  $("compareHelp").hidden = !!choices.length;
}
function sizing(panel, l) {
  const row = timeline(p, ...size)[p.order.indexOf(selected)],
    aspect = row.w / row.h;
  const q = fit(l.toy, l.params, aspect);
  const current = (q.width / q.height) * (l.toy === "crop" ? aspect : 1);
  const select = document.createElement("select");
  select.id = "ratio";
  select.setAttribute("aria-label", "Aspect ratio");
  select.append(
    option("free", "Free dimensions"),
    option("lock", "Lock current ratio"),
    option(String(aspect), "Input ratio"),
  );
  for (const [x, y] of [
    [1, 1],
    [4, 3],
    [3, 4],
    [3, 2],
    [2, 3],
    [16, 9],
    [9, 16],
    [5, 4],
    [4, 5],
    [21, 9],
  ])
    select.append(option(String(x / y), x + " : " + y));
  if (q.ratio)
    select.value = [...select.options].some((o) => o.value === String(q.ratio))
      ? String(q.ratio)
      : "lock";
  select.onchange = () =>
    run(() =>
      change(() => {
        const ratio =
          select.value === "free"
            ? 0
            : select.value === "lock"
              ? current
              : Number(select.value);
        const next = fit(
          l.toy,
          {
            ...q,
            ratio,
            ...(l.toy === "crop" && ratio && select.value !== "lock"
              ? { width: 1 }
              : {}),
          },
          aspect,
        );
        validate(l.toy, next);
        parameters(p, selected, next);
      }),
    );
  panel.append(select);
  return { aspect, q };
}
import { markup } from "./shell.js";
import { connectCloud } from "./cloud.js";
const root = document.querySelector("#app");
root.classList.add("imageplayground");
root.innerHTML = markup;
let cloud = null;
const hosted =
  new URL(location.href).searchParams.get("app") === "imageplayground";
if (hosted) {
  try {
    const base = new URL("../../../shared-profiles/", import.meta.url);
    const [profiles, sync, binary] = await Promise.all(
      ["profiles.js", "sync.js", "binary-assets.js"].map(
        (x) => import(new URL(x, base)),
      ),
    );
    const profile = profiles.currentProfile();
    db.useProfile(profile.id);
    cloud = await connectCloud(profile, { profiles, sync, binary }, (s) => {
      document.getElementById("drive").dataset.state = s.phase;
      document.getElementById("cloud-status").textContent =
        s.phase === "error"
          ? s.error.message
          : s.phase === "conflict"
            ? "Drive conflict — local edits kept"
            : "Drive: " + s.phase;
    });
  } catch (e) {
    document.getElementById("cloud-status").textContent = e.message;
    throw e;
  }
}
import { createProject, add, structural, parameters, step } from "./project.js";
import { toys, defaults, validate } from "./toys.js";
import * as db from "./storage.js";
import { renderImage as rawRender, cancelRendering } from "./renderer.js";
const $ = (id) => document.getElementById(id),
  uid = () => crypto.randomUUID();
let p,
  blob,
  selected = null,
  generation = 0,
  urls = [],
  timer;
const status = (s) => ($("status").textContent = s);
function option(value, label) {
  return new Option(label, value);
}
function button(label, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = () => run(fn);
  return b;
}
let busy = false;
async function run(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    alertUser(e.message);
  } finally {
    busy = false;
  }
}
async function library() {
  const projects = await db.list();
  $("projects").replaceChildren(
    option("", "Select project"),
    ...projects.map((x) => option(x.id, x.name)),
  );
  if (p) $("projects").value = p.id;
  return projects;
}
async function load(id) {
  $("sheet").close();
  const projects = await db.list();
  const next = projects.find((x) => x.id === id);
  if (!next) {
    p = null;
    blob = null;
    selected = null;
    generation++;
    clearTimeout(timer);
    cancelRendering();
    urls.forEach(URL.revokeObjectURL);
    urls = [];
    $("editor").hidden = true;
    $("empty").hidden = false;
    $("share").disabled = true;
    $("title").textContent = "ImagePlayground";
    $("sheet").close();
    return;
  }
  p = next;
  p.order = ordered(p, p.order);
  blob = await db.asset(p.source);
  if (!blob) throw Error("Source missing");
  const bitmap = await createImageBitmap(blob);
  size = [bitmap.width, bitmap.height];
  bitmap.close();
  selected = null;
  $("editor").hidden = false;
  refresh();
}
async function change(fn, assets = []) {
  const prior = structuredClone(p);
  try {
    fn();
    if (assets.length) (p.inputs ??= []).push(...assets.map(([key]) => key));
    await db.save(p, assets);
  } catch (e) {
    p = prior;
    refresh();
    throw e;
  }
  cloud?.changed();
  refresh();
}
function refresh() {
  $("empty").hidden = true;
  $("share").disabled = false;
  $("title").textContent = p.name;
  const targets = [
    option("final", "Final output"),
    option("source", "Original"),
    ...p.order.map((id, i) =>
      option(id, i + 1 + ". " + names[p.layers[id].toy]),
    ),
  ];
  for (const key of ["output", "compare"]) {
    const el = $(key),
      old = el.value;
    el.replaceChildren(
      ...(key === "compare" ? [option("", "Off")] : []),
      ...targets.map((o) => o.cloneNode(true)),
    );
    if ([...el.options].some((o) => o.value === old)) el.value = old;
  }
  compareOptions();
  for (const dir of ["undo", "redo"]) $(dir).disabled = !p.global[dir].length;
  const layers = $("layers");
  layers.replaceChildren();
  if (!p.order.length)
    layers.textContent = "Add a filter to create your first layer.";
  for (const [i, id] of p.order.entries()) {
    const l = p.layers[id],
      row = document.createElement("div");
    row.className = "layer" + (id === selected ? " active" : "");
    const edit = button(i + 1 + ". " + names[l.toy], () => {
      selected = id;
      refresh();
      tab("adjust");
    });
    row.append(edit);
    const action = (i, label, fn, off = false) => {
      const b = button(label, fn);
      b.innerHTML = icon(i);
      b.title = label;
      b.setAttribute("aria-label", label);
      b.disabled = off;
      row.append(b);
    };
    const move = (j) =>
      change(() =>
        structural(p, () => {
          [p.order[i], p.order[j]] = [p.order[j], id];
        }),
      );
    action(
      l.enabled ? "eye" : "eye-off",
      l.enabled ? "Disable" : "Enable",
      () => change(() => structural(p, () => (l.enabled = !l.enabled))),
    );
    action("arrow-up", "Move up", () => move(i - 1), !i || i === boundary(p));
    action(
      "arrow-down",
      "Move down",
      () => move(i + 1),
      i === p.order.length - 1 || i + 1 === boundary(p),
    );
    action("copy", "Duplicate", () =>
      change(() => add(p, uid(), l.toy, l.params, i + 1)),
    );
    action("trash-2", "Delete layer", () =>
      change(() => structural(p, () => p.order.splice(i, 1))),
    );
    layers.append(row);
  }
  const panel = $("params");
  panel.replaceChildren();
  if (!p.order.includes(selected)) selected = p.order.at(-1);
  if (selected) {
    const l = p.layers[selected];
    panel.innerHTML =
      "<div class=bar><strong>" +
      names[l.toy] +
      "</strong>" +
      btn("back", "Undo adjustment", "undo-2", true) +
      btn("forward", "Redo adjustment", "redo-2", true) +
      "</div>";
    for (const [k, d] of [
      ["back", "undo"],
      ["forward", "redo"],
    ]) {
      $(k).disabled = !l.history[d].length;
      $(k).onclick = () => run(() => change(() => step(p, selected, d)));
    }
    if (modes[l.toy])
      panel.append(
        button("Edit rules & AI profile", () => openLab(l.toy, selected)),
      );
    if (l.toy === "guided")
      panel.append(
        button("Edit perspective guides", () => openGuides(selected)),
      );
    if (l.toy === "kernel")
      panel.append(
        button(
          "Edit matrix · " + l.params.width + " × " + l.params.height,
          () => matrix(l.params, selected),
        ),
      );
    const sizingState = ["crop", "resize"].includes(l.toy)
      ? sizing(panel, l)
      : null;
    for (const [key, s] of Object.entries(controls(l.toy))) {
      const label = document.createElement("label"),
        range = document.createElement("input"),
        number = document.createElement("input");
      label.append(key);
      for (const [el, type] of [
        [range, "range"],
        [number, "number"],
      ]) {
        Object.assign(el, {
          type,
          min: s.min,
          max: s.max,
          step: s.step,
          value: sizingState?.q[key] ?? l.params[key] ?? s.value,
        });
        el.setAttribute("aria-label", key + " " + type);
        const read = () => {
          let next = {
            ...(sizingState?.q ?? l.params),
            [key]: el.valueAsNumber,
          };
          if (sizingState && next.ratio)
            next = fit(l.toy, next, sizingState.aspect, key);
          else if (l.toy === "crop" && ["x", "y"].includes(key)) {
            const dim = key === "x" ? "width" : "height";
            next[dim] = Math.min(next[dim], +(1 - next[key]).toFixed(2));
          }
          validate(l.toy, next);
          return next;
        };
        el.onchange = () =>
          run(() => change(() => parameters(p, selected, read())));
        if (el === range)
          el.oninput = () => {
            number.value = el.value;
            try {
              const temp = structuredClone(p);
              temp.layers[selected].params = read();
              schedule(temp);
            } catch {}
          };
        label.append(el);
      }
      panel.append(label);
    }
  } else panel.textContent = "Select a layer or add a filter to adjust it.";
  $("results").replaceChildren(
    ...p.results.map((r) => {
      const row = document.createElement("div");
      row.className = "pair";
      row.append(
        button(r.name, async () => download(await db.asset(r.id), r.name)),
        button("Remove", async () => {
          if (!confirm("Remove this saved result?")) return;
          const next = structuredClone(p);
          next.results = next.results.filter((x) => x.id !== r.id);
          await db.deleteResult(next, r.id);
          p = next;
          cloud?.changed();
          refresh();
        }),
      );
      return row;
    }),
  );
  schedule();
}
function target(key) {
  const v = $(key).value;
  return v === "final" ? null : v;
}
function schedule(snapshot = p) {
  clearTimeout(timer);
  const g = ++generation;
  cancelRendering();
  timer = setTimeout(async () => {
    try {
      const a = await renderImage(blob, snapshot, target("output"));
      if (g !== generation) return;
      const b = $("compare").value
        ? await renderImage(blob, snapshot, target("compare"))
        : null;
      if (g !== generation) return;
      urls.forEach(URL.revokeObjectURL);
      urls = [];
      for (const [id, data] of [
        ["primary", a],
        ["secondary", b],
      ]) {
        const el = $(id);
        el.hidden = !data;
        if (data) {
          const url = URL.createObjectURL(data);
          urls.push(url);
          el.src = url;
        }
      }
      status("Saved locally");
      clip();
    } catch (e) {
      if (g === generation) alertUser(e.message);
    }
  }, 100);
}
function clip() {
  const d = $("divider"),
    v = $("split").value,
    vertical = $("axis").value === "vertical";
  d.hidden = $("secondary").hidden;
  d.style.cssText = vertical
    ? "left:" + v + "%;top:0;bottom:0;width:2px"
    : "top:" + v + "%;left:0;right:0;height:2px";
  const n = 100 - Number($("split").value);
  $("secondary").style.clipPath =
    $("axis").value === "vertical"
      ? `inset(0 ${n}% 0 0)`
      : `inset(0 0 ${n}% 0)`;
}
function download(data, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$("import").onchange = () =>
  run(async () => {
    const file = $("import").files[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024)
      throw Error("Maximum image size is 20 MiB");
    const bitmap = await createImageBitmap(file);
    const tooLarge = bitmap.width * bitmap.height > 40000000;
    bitmap.close();
    if (tooLarge) throw Error("Image exceeds 40 million pixels");
    const project = createProject(uid(), file.name, uid());
    if (file.size > 20 * 1024 * 1024)
      throw Error("Maximum image size is 20 MiB");
    await db.importProject(project, file);
    $("import").value = "";
    cloud?.changed();
    await load(project.id);
    await library();
  });
$("projects").onchange = () => run(() => load($("projects").value));
for (const dir of ["undo", "redo"])
  $(dir).onclick = () => run(() => change(() => step(p, null, dir)));
for (const key of ["output", "compare"])
  $(key).onchange = () => {
    if (!busy) {
      compareOptions();
      schedule();
    }
  };
for (const key of ["axis", "split"]) $(key).oninput = clip;
$("export").onclick = () =>
  run(async () => {
    clearTimeout(timer);
    generation++;
    cancelRendering();
    try {
      download(
        await renderImage(blob, p, target("output"), Infinity),
        p.name.replace(/\.[^.]+$/, "") + ".png",
      );
    } finally {
      schedule();
    }
  });
$("result").onclick = () =>
  run(async () => {
    clearTimeout(timer);
    generation++;
    cancelRendering();
    const data = await renderImage(blob, p, target("output"), Infinity),
      id = uid();
    if (data.size > 20 * 1024 * 1024)
      throw Error("Saved result exceeds 20 MiB; export locally instead");
    const next = structuredClone(p);
    next.results.push({ id, name: `Result ${p.results.length + 1}.png` });
    await db.saveResult(next, id, data);
    $("message").textContent = "Result saved";
    p = next;
    cloud?.changed();
    refresh();
  });
$("home").hidden = !hosted;
$("home").onclick = () => {
  if (busy) return;
  globalThis.__APP_LAUNCHER__?.returnToLauncher();
};
$("sync").disabled = $("restore").disabled = !cloud;
$("rename").onclick = () =>
  run(async () => {
    const name = prompt("Project name", p.name)?.trim();
    if (!name) return;
    await change(() => {
      p.name = name.slice(0, 160);
    });
    await library();
  });
$("delete-project").onclick = () =>
  run(async () => {
    if (
      !confirm(
        "Delete this project and its saved results? This will also sync the deletion to Drive.",
      )
    )
      return;
    await db.deleteProject(p);
    cloud?.changed();
    await load("");
    await library();
  });
$("sync").onclick = () =>
  run(async () => {
    await cloud.push();
    $("message").textContent = "Synced to Drive";
  });
$("restore").onclick = () =>
  run(async () => {
    if (
      await cloud.pull(
        (local) =>
          !local.projects.length ||
          confirm(
            "Replace local ImagePlayground projects with the current Drive backup? Unsynced local edits will be lost.",
          ),
      )
    ) {
      p = null;
      selected = null;
      blob = null;
      generation++;
      clearTimeout(timer);
      cancelRendering();
      $("editor").hidden = true;
      $("empty").hidden = false;
      $("share").disabled = true;
      $("title").textContent = "ImagePlayground";
      $("sheet").close();
      await library();
    }
  });
import { btn, names } from "./shell.js";
import { icon } from "./icons.js";
import { presets, checkKernel } from "./kernel.js";
let hideTimer;
function alertUser(msg) {
  if ($("sheet").open) {
    $("message").textContent = msg;
    return;
  }
  $("notice").textContent = msg;
  $("notice").hidden = false;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => ($("notice").hidden = true), 5000);
}
function tab(id) {
  for (const k of ["filters", "stack", "adjust", "versus"]) {
    $(k + "Pane").hidden = k !== id;
    $(k).setAttribute("aria-pressed", k === id);
  }
}
for (const k of ["filters", "stack", "adjust", "versus"])
  $(k).onclick = () => {
    tab(k);
    if (k === "versus" && !$("compare").value) {
      if (!$("compare").disabled) $("compare").selectedIndex = 1;
      compareOptions();
      schedule();
    }
  };
function sheet(id, title) {
  for (const k of ["library", "drive", "export", "matrix", "guide", "lab"])
    $(k + "Pane").hidden = k !== id;
  $("heading").textContent = title;
  $("message").textContent = "";
  $("rename").disabled = $("delete-project").disabled = !p;
  $("sheet").showModal();
}
$("close").onclick = () => $("sheet").close();
$("files").onclick = $("browse").onclick = () => sheet("library", "Projects");
$("drive").onclick = () => sheet("drive", "Google Drive");
$("share").onclick = () => sheet("export", "Export & results");
$("open").onclick = $("new").onclick = () => {
  $("sheet").close();
  $("import").click();
};
$("expand").onclick = () => $("editor").classList.toggle("wide");
$("stage").onpointerdown = (e) => {
  if (!$("secondary").hidden) {
    $("stage").setPointerCapture(e.pointerId);
    drag(e);
  }
};
$("stage").onpointermove = (e) => {
  if ($("stage").hasPointerCapture(e.pointerId)) drag(e);
};
function drag(e) {
  const r = $("stage").getBoundingClientRect();
  $("split").value =
    100 *
    ($("axis").value === "vertical"
      ? (e.clientX - r.left) / r.width
      : (e.clientY - r.top) / r.height);
  clip();
}
function insert(k, params, assets = []) {
  $("output").value = "final";
  return change(() => {
    selected = uid();
    add(p, selected, k, params);
  }, assets).then(() => tab("adjust"));
}
for (const k of Object.keys(names))
  $(k).onclick = () =>
    run(() =>
      modes[k]
        ? openLab(k)
        : k === "guided"
          ? openGuides()
          : k === "kernel"
            ? matrix(defaults(k))
            : insert(k, defaults(k)),
    );
import { guides } from "./guides.js";
import { controls } from "./toys.js";
async function openGuides(id) {
  const index = id ? p.order.indexOf(id) : boundary(p);
  const image = await renderImage(
    blob,
    p,
    index ? p.order[index - 1] : "source",
    1400,
  );
  sheet("guide", "Perspective guides");
  await guides(
    $("guidePane"),
    image,
    id ? p.layers[id].params : null,
    async (q) => {
      validate("guided", q);
      if (id) await change(() => parameters(p, id, q));
      else await insert("guided", q);
      $("sheet").close();
    },
  );
}
function matrix(initial, id) {
  sheet("matrix", "Custom kernel");
  $("matrixPane").innerHTML =
    '<select id=preset aria-label="Kernel preset"></select><div class=dims><label>Columns<input id=cols type=number min=1 max=15></label><label>Rows<input id=rows type=number min=1 max=15></label><button id=build>Build grid</button></div><div id=grid></div><div class=pair><label>Divisor<input id=divisor></label><label>Bias<input id=bias></label></div><button id=apply>Apply kernel</button>';
  $("preset").append(
    option("", "Custom"),
    ...Object.keys(presets).map((k) => option(k, k)),
  );
  function draw(q) {
    $("cols").value = q.width;
    $("rows").value = q.height;
    $("bias").value = q.bias;
    $("divisor").value = q.divisor;
    $("grid").style.gridTemplateColumns =
      "repeat(" + q.width + ",minmax(48px,1fr))";
    $("grid").replaceChildren(
      ...q.values.map((v, i) => {
        const input = document.createElement("input");
        input.value = v;
        input.setAttribute(
          "aria-label",
          "Row " +
            (1 + Math.floor(i / q.width)) +
            " column " +
            ((i % q.width) + 1),
        );
        input.onfocus = () => input.select();
        if (i === (q.height >> 1) * q.width + (q.width >> 1))
          input.className = "anchor";
        return input;
      }),
    );
  }
  draw(initial);
  $("preset").value =
    Object.keys(presets).find(
      (k) => JSON.stringify(presets[k]) === JSON.stringify(initial),
    ) || "";
  $("preset").onchange = () => {
    if ($("preset").value) draw(presets[$("preset").value]);
  };
  $("matrixPane").oninput = (e) => {
    if (e.target.id !== "preset") $("preset").value = "";
  };
  $("build").onclick = () =>
    run(() => {
      const width = +$("cols").value,
        height = +$("rows").value;
      if (
        ![width, height].every((n) => Number.isInteger(n) && n >= 1 && n <= 15)
      )
        throw Error("Enter 1–15 columns and rows.");
      const values = Array(width * height).fill(0);
      values[(height >> 1) * width + (width >> 1)] = 1;
      draw({ width, height, values, bias: 0, divisor: 1 });
      $("preset").value = "";
    });
  $("apply").onclick = () =>
    run(async () => {
      const num = (e) => (e.value.trim() ? Number(e.value) : NaN);
      const q = {
        width: num($("cols")),
        height: num($("rows")),
        values: Array.from($("grid").children, num),
        bias: num($("bias")),
        divisor: num($("divisor")),
      };
      if (
        !$("grid").style.gridTemplateColumns.startsWith(
          "repeat(" + q.width + ",",
        ) ||
        q.width * q.height !== q.values.length
      )
        throw Error("Tap Build grid for this size first.");
      if (initial.mix !== undefined) q.mix = initial.mix;
      checkKernel(q);
      if (id) await change(() => parameters(p, id, q));
      else await insert("kernel", q);
      $("sheet").close();
    });
}
tab("filters");
$("share").disabled = true;

run(async () => {
  const list = await library();
  if (list.length) await load(list.at(-1).id);
  if (cloud)
    void cloud
      .start()
      .catch((e) => ($("cloud-status").textContent = e.message));
});

import { modes } from "./lab.js";
import { studio } from "./studio.js";
import { plan } from "./project.js";
async function renderImage(data, project, target, max) {
  const ids = new Set(
    plan(project, target).flatMap((l) => l.params.inputs || []),
  );
  const media = Object.fromEntries(
    await Promise.all([...ids].map(async (id) => [id, await db.asset(id)])),
  );
  return rawRender(data, { ...project, media }, target, max);
}
async function openLab(k, id) {
  const index = id ? p.order.indexOf(id) : p.order.length;
  const input = await renderImage(
    blob,
    p,
    index ? p.order[index - 1] : "source",
    1600,
  );
  const q = id ? p.layers[id].params : defaults(k);
  const photos = await Promise.all(
    (q.inputs || []).map(async (key) => [key, await db.asset(key)]),
  );
  sheet("lab", names[k]);
  await studio(
    $("labPane"),
    k,
    input,
    q,
    photos,
    download,
    async (params, assets) => {
      validate(k, params);
      if (id) await change(() => parameters(p, id, params), assets);
      else await insert(k, params, assets);
      $("sheet").close();
    },
  );
}
