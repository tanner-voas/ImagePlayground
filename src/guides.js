import { guideBox } from "./geometry.js";
export async function guides(host, blob, initial, save) {
  const bitmap = await createImageBitmap(blob),
    aspect = bitmap.width / bitmap.height;
  const pts = structuredClone(initial?.points || []);
  host.innerHTML =
    '<p>Tap two ends of each side. Use opposite sides or a corner. Add a third side to refine the box.</p><canvas id="guideCanvas"></canvas><p id="hint" role="status"></p><div class="pair"><button id="removePoint">Undo point</button><button id="clearPoints">Clear</button></div><button id="fillGuide" aria-pressed="true">Expand to fit</button><select id="shape" aria-label="Output shape"><option value="1">Square crop</option><option value="0">Keep image ratio</option></select><button id="rectify">Apply perspective</button>';
  const $ = (id) => host.querySelector("#" + id),
    c = $("guideCanvas"),
    ctx = c.getContext("2d");
  c.width = bitmap.width;
  c.height = bitmap.height;
  const image = bitmap;
  host
    .closest("dialog")
    .addEventListener("close", () => bitmap.close(), { once: true });
  $("shape").value = String(initial?.square ?? 1);
  let expand = initial ? !!initial.expand : true;
  $("fillGuide").onclick = () => {
    expand = !expand;
    paint();
  };
  function paint() {
    $("fillGuide").setAttribute("aria-pressed", expand);
    $("fillGuide").textContent = "Expand to fit · " + (expand ? "On" : "Off");
    ctx.drawImage(image, 0, 0, c.width, c.height);
    const unit = c.width / (c.getBoundingClientRect().width || 320);
    const xy = (a) => [a[0] * c.width, a[1] * c.height];
    ctx.lineWidth = unit * 2;
    ctx.strokeStyle = "#94ffe1";
    $("rectify").disabled = true;
    try {
      const box = guideBox(pts, aspect, expand);
      ctx.beginPath();
      box.forEach((a) => ctx.lineTo(...xy(a)));
      ctx.closePath();
      ctx.fillStyle = "#8bffdc24";
      ctx.fill();
      ctx.setLineDash([5 * unit, 4 * unit]);
      ctx.stroke();
      ctx.setLineDash([]);
      $("rectify").disabled = false;
      $("hint").textContent =
        pts.length === 4
          ? "Box ready · Add a third line or apply."
          : "Box ready · Drag a point to refine.";
    } catch (e) {
      $("hint").textContent =
        pts.length % 2
          ? "Tap the other endpoint"
          : pts.length < 4
            ? "Start line " + (1 + pts.length / 2)
            : e.message;
    }
    pts.forEach((a, i) => {
      ctx.beginPath();
      if (i % 2) {
        ctx.moveTo(...xy(pts[i - 1]));
        ctx.lineTo(...xy(a));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(...xy(a), 5 * unit, 0, Math.PI * 2);
      ctx.fillStyle = "#142629";
      ctx.fill();
      ctx.stroke();
    });
  }
  const point = (e) => {
    const r = c.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(
      (v) => Math.min(1, Math.max(0, v)),
    );
  };
  let active = -1,
    existing = false,
    moved = false;
  c.onpointerdown = (e) => {
    const a = point(e),
      r = c.getBoundingClientRect();
    active = pts.findIndex(
      (b) => Math.hypot((a[0] - b[0]) * r.width, (a[1] - b[1]) * r.height) < 12,
    );
    existing = active >= 0;
    moved = false;
    if (active < 0 && pts.length < 6) active = pts.push(a) - 1;
    c.setPointerCapture(e.pointerId);
    paint();
  };
  c.onpointermove = (e) => {
    if (active >= 0 && c.hasPointerCapture(e.pointerId)) {
      moved = true;
      pts[active] = point(e);
      paint();
    }
  };
  c.onpointerup = () => {
    if (existing && !moved && pts.length < 6 && pts.length >= 2) {
      pts.push([...pts[active]]);
      paint();
    }
    active = -1;
  };
  $("removePoint").onclick = () => {
    pts.pop();
    paint();
  };
  $("clearPoints").onclick = () => {
    pts.length = 0;
    paint();
  };
  $("rectify").onclick = async () => {
    try {
      guideBox(pts, aspect, expand);
      $("rectify").disabled = true;
      await save({
        points: structuredClone(pts),
        aspect,
        square: +$("shape").value,
        expand,
      });
    } catch (e) {
      $("hint").textContent = e.message;
      $("rectify").disabled = false;
    }
  };
  paint();
}
