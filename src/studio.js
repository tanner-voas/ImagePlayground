import { modes, specs, check, parseProfile } from "./lab.js";
import { analyze, prompt, archive, snap } from "./brief.js";
import { renderImage } from "./renderer.js";
const png = (c) =>
  new Promise((resolve, reject) =>
    c.toBlob((x) => (x ? resolve(x) : reject(Error("Unable to encode PNG")))),
  );
async function decode(file, limit = 1600) {
  const b = await createImageBitmap(file),
    s = Math.min(1, limit / Math.max(b.width, b.height)),
    c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(b.width * s));
  c.height = Math.max(1, Math.round(b.height * s));
  c.getContext("2d", { willReadFrequently: true }).drawImage(
    b,
    0,
    0,
    c.width,
    c.height,
  );
  b.close();
  return c;
}
const pixels = (c) => c.getContext("2d").getImageData(0, 0, c.width, c.height);
const stringify = (o) => JSON.stringify(o, null, 2);
export async function studio(root, k, input, initial, photos, download, save) {
  const source = await decode(input),
    image = pixels(source),
    stats = analyze(image),
    [title, , help, , count] = modes[k],
    original = new Set(photos.map(([key]) => key));
  let { inputs, ...q } = structuredClone(initial),
    draft = [],
    revision = 0;
  const portal = k === "portal";
  root.innerHTML = `
 <div class="art"><canvas id="proof"></canvas><span id="badge">Input</span></div>
 <div id="readings"></div><div id="hist" aria-label="Luminance histogram"></div>
 <p>${help}</p>
 ${portal ? '<div class="pair"><button id="trace">New lasso</button><button id="snap">Snap edges</button></div><div class="pair"><button id="undoSnap">Undo snap</button><button id="cancelTrace">Cancel lasso</button></div>' : ""}
 ${count ? '<input id="refs" type="file" accept="image/*" hidden><button id="choose">Choose reference photos</button><div id="thumbs"></div>' : ""}
 <details open><summary>Profile &amp; analysis<span aria-hidden="true">⌄</span></summary>
 <input id="goal" aria-label="Creative goal" placeholder="What should the LLM aim for?" maxlength="600">
 <div class="pair"><button id="brief">Export AI ZIP</button><button id="receive">Load profile</button></div>
 <input hidden type="file" accept=".json,application/json" id="profileFile">
 <div class="pair"><button id="analysis">Analysis JSON</button><button id="saveRules">Save profile</button></div>
 <small>ZIP includes the layer input and references as PNGs. Share only with a model you trust.</small></details>
 <h4 id="ruleTitle">Layer rules</h4><div id="rules"></div>
 <div class="labFoot"><div role="status" id="feedback"></div><div class="pair"><button id="previewLab">Preview</button><button id="applyLab">Apply layer</button></div></div>`;
  const $ = (id) => root.querySelector("#" + id),
    canvas = $("proof"),
    ctx = canvas.getContext("2d");
  canvas.width = image.width;
  canvas.height = image.height;
  $("readings").textContent =
    stats.width +
    " × " +
    stats.height +
    "  ·  Light " +
    stats.brightness +
    "  ·  Contrast " +
    stats.contrast +
    "  ·  Edges " +
    stats.edgePercent +
    "%";
  for (const n of stats.histogram) {
    const bar = document.createElement("i");
    bar.style.height = 2 + (22 * n) / Math.max(...stats.histogram) + "px";
    $("hist").append(bar);
  }
  let pending = false;
  function action(id, fn, event = "onclick") {
    $(id)[event] = async () => {
      if (pending) return;
      pending = true;
      $("feedback").textContent = "";
      $("applyLab").disabled = $("previewLab").disabled = true;
      try {
        await fn();
      } catch (e) {
        $("feedback").textContent = e.message;
      } finally {
        $("applyLab").disabled = $("previewLab").disabled = false;
        pending = false;
      }
    };
  }
  function draw() {
    revision++;
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0);
    $("badge").textContent = "Input";
    ctx.strokeStyle = "#8dfbe0";
    ctx.lineWidth = Math.max(1, w / 160);
    ctx.fillStyle = "#112a26";
    if (portal) {
      const pts = draft.length ? draft : q.points;
      ctx.beginPath();
      for (const [x, y] of pts) ctx.lineTo(x * w, y * h);
      if (pts.length === 4) ctx.closePath();
      ctx.stroke();
      for (const [x, y] of pts) {
        ctx.beginPath();
        ctx.arc(x * w, y * h, w / 75, 0, 7);
        ctx.fill();
        ctx.stroke();
      }
      if (draft.length) $("badge").textContent = draft.length + " / 4";
    } else if ("centerX" in q && (k !== "genes" || q.selection === 3)) {
      ctx.beginPath();
      ctx.arc((q.centerX * w) / 100, (q.centerY * h) / 100, w / 45, 0, 7);
      ctx.stroke();
    }
  }
  function controls() {
    $("rules").replaceChildren();
    for (const [key, [, min, max, step = 1]] of Object.entries(specs(k))) {
      const row = document.createElement("label"),
        range = document.createElement("input"),
        num = document.createElement("input");
      row.textContent = key.replace(/[A-Z]/g, (v) => " " + v.toLowerCase());
      const labels = {
        feature: ["Full color", "Chroma", "Fine texture", "Broad tone"],
        selection: [
          "Highlights",
          "Shadows",
          "Edges",
          "Around tap",
          "Everywhere",
        ],
        boundary: ["Clamp", "Wrap"],
        crossover: ["Blocks", "Rows", "Columns"],
        shape: ["Circles", "Rectangles", "Triangles"],
        surface: ["Chrome", "Gold", "Porcelain", "Lava"],
        view: ["Band pass", "Log spectrum", "Phase only", "Band stop"],
        swap: ["Base first", "Detail first"],
        invert: ["Normal", "Inverted"],
        absolute: ["Signed", "Magnitude"],
      }[key];
      if (labels) {
        const select = document.createElement("select");
        labels.forEach((label, i) => select.add(new Option(label, i)));
        select.value = q[key];
        select.setAttribute("aria-label", key);
        select.style.gridColumn = "2 / 4";
        select.onchange = () => {
          q[key] = Number(select.value);
          draw();
          $("ruleTitle").textContent = "Edited rules";
        };
        row.append(select);
        $("rules").append(row);
        continue;
      }
      for (const el of [range, num]) {
        Object.assign(el, {
          type: el === range ? "range" : "number",
          min,
          max,
          step,
          value: q[key],
        });
        el.setAttribute(
          "aria-label",
          key + (el === range ? " slider" : " value"),
        );
        el[el === range ? "oninput" : "onchange"] = () => {
          if (!el.checkValidity() || !el.value) {
            el.value = q[key];
            return;
          }
          num.value = range.value = el.value;
          q[key] = Number(el.value);
          draw();
          $("ruleTitle").textContent = "Edited rules";
        };
      }
      row.append(range, num);
      $("rules").append(row);
    }
  }
  let before;
  if (portal) {
    action("trace", () => {
      draft = [];
      draw();
      $("badge").textContent = "Tap top left";
    });
    action("cancelTrace", () => {
      draft = [];
      draw();
    });
    action("snap", () => {
      if (draft.length) throw Error("Finish the four corners first");
      const points = snap(image, q.points, q.search);
      check(k, { ...q, points });
      before = q.points;
      q.points = points;
      draw();
    });
    action("undoSnap", () => {
      if (before) q.points = before;
      before = null;
      draft = [];
      draw();
    });
  }
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    if (portal) {
      draft.push([x, y]);
      if (draft.length === 4) {
        try {
          check(k, { ...q, points: draft });
          q.points = draft;
          before = null;
          $("feedback").textContent = "Tap Snap edges to refine.";
        } catch (err) {
          $("feedback").textContent = err.message;
        }
        draft = [];
      }
    } else if ("centerX" in q) {
      q.centerX = Math.round(100 * x);
      q.centerY = Math.round(100 * y);
      if (k === "genes") q.selection = 3;
      controls();
    }
    draw();
  };
  async function thumbs() {
    $("thumbs").replaceChildren();
    for (const [, file] of photos) $("thumbs").append(await decode(file, 64));
    $("choose").textContent = photos.length
      ? "Replace references (" + photos.length + ")"
      : count === 1
        ? "Choose second photo"
        : "Choose tile photos";
  }
  if (count) {
    $("refs").multiple = count > 1;
    $("choose").onclick = () => $("refs").click();
    action(
      "refs",
      async () => {
        const files = [...$("refs").files];
        $("refs").value = "";
        if (!files.length) return;
        if (files.length > count) throw Error("Maximum " + count + " photos");
        const next = [];
        for (const f of files)
          next.push([
            crypto.randomUUID(),
            await png(await decode(f, k === "tiles" ? 256 : 1024)),
          ]);
        photos = next;
        await thumbs();
        draw();
      },
      "onchange",
    );
    await thumbs();
  }
  const profile = () => ({ version: 1, mode: k, settings: q });
  const params = () => {
    if (draft.length) throw Error("Complete or cancel the lasso");
    const a = count ? { ...q, inputs: photos.map(([id]) => id) } : q;
    check(k, a, true);
    return a;
  };
  async function analysis() {
    const references = [];
    for (const [, file] of photos)
      references.push(analyze(pixels(await decode(file))));
    return {
      goal: $("goal").value,
      input: stats,
      references,
      template: profile(),
    };
  }
  const json = (name, o) =>
    download(
      new Blob([stringify(o)], { type: "application/json" }),
      name + ".json",
    );
  action("analysis", async () => json("analysis", await analysis()));
  action("saveRules", () => {
    check(k, q);
    json(k + "-profile", profile());
  });
  action("brief", async () => {
    params();
    const files = {
      "input.png": input,
      "PROMPT.txt": prompt(k),
      "analysis.json": stringify(await analysis()),
    };
    photos.forEach(
      ([, file], i) =>
        (files["reference-" + String(i + 1).padStart(2, "0") + ".png"] = file),
    );
    download(await archive(files), k + "-brief.zip");
  });
  async function preview() {
    const a = params(),
      rev = revision;
    $("feedback").textContent = "Rendering…";
    const data = await renderImage(
      input,
      {
        order: ["lab"],
        layers: { lab: { toy: k, enabled: true, params: a } },
        media: Object.fromEntries(photos),
      },
      null,
      1024,
    );
    const result = await decode(data);
    $("feedback").textContent = "";
    if (rev !== revision) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(result, 0, 0, canvas.width, canvas.height);
    $("badge").textContent = "Preview · tap for input";
    root.closest("dialog").scrollTop = 0;
  }
  const tap = canvas.onclick;
  canvas.onclick = (e) => {
    if ($("badge").textContent.startsWith("Preview")) draw();
    else tap(e);
  };
  $("receive").onclick = () => $("profileFile").click();
  action(
    "profileFile",
    async () => {
      const file = $("profileFile").files[0];
      $("profileFile").value = "";
      if (!file) return;
      if (file.size > 65536) throw Error("Profile exceeds 64 KB");
      q = parseProfile(k, JSON.parse(await file.text()));
      draft = [];
      before = null;
      controls();
      draw();
      $("ruleTitle").textContent = "Imported rules · " + title;
      await preview();
    },
    "onchange",
  );
  action("previewLab", preview);
  action("applyLab", () =>
    save(
      params(),
      photos.filter(([id]) => !original.has(id)),
    ),
  );
  controls();
  draw();
  root.closest("dialog").scrollTop = 0;
}
