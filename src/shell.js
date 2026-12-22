import { modes } from "./lab.js";
import { icon } from "./icons.js";
export const groups = {
  "Light & color": {
    exposure: "Exposure",
    gamma: "Gamma",
    balance: "Balance",
    levels: "Levels",
    tones: "Tones",
    vibrance: "Vibrance",
    mono: "Mono",
    sepia: "Sepia",
    brightness: "Brightness",
    contrast: "Contrast",
    saturation: "Saturation",
    "hue-shift": "Hue shift",
  },
  "Creative lab": Object.fromEntries(
    Object.entries(modes)
      .slice(0, 8)
      .map(([k, v]) => [k, v[0]]),
  ),
  "Computer vision": Object.fromEntries(
    Object.entries(modes)
      .slice(8)
      .map(([k, v]) => [k, v[0]]),
  ),
  Geometry: {
    guided: "Guides",
    lens: "Lens",
    skew: "Skew",
    twirl: "Twirl",
    crop: "Crop",
    resize: "Resize",
    rotate: "Rotate",
    flip: "Flip",
  },
  Effects: {
    "gaussian-blur": "Blur",
    sharpen: "Sharpen",
    pixelate: "Pixelate",
    vignette: "Vignette",
  },
  "Detail & noise": {
    unsharp: "Unsharp",
    bilateral: "Bilateral",
    median: "Median",
    grain: "Grain",
  },
  "Edges & shapes": {
    sobel: "Edges",
    relief: "Relief",
    erode: "Erode",
    dilate: "Dilate",
  },
  Creative: {
    invert: "Invert",
    solar: "Solarize",
    poster: "Posterize",
    threshold: "Threshold",
    dither: "Dither",
    rgbshift: "RGB-shift",
  },
  Advanced: { kernel: "Kernel" },
};
export const names = Object.assign({}, ...Object.values(groups));
export const btn = (id, label, i, compact = false) =>
  `<button id="${id}" title="${label}" aria-label="${label}">${icon(i)}${compact ? "" : label}</button>`;
export const markup = `
<header>${btn("home", "Workspace", "house", true)}<button id="files">${icon("folder")}<span id="title">ImagePlayground</span>${icon("chevron-down")}</button>${btn("drive", "Drive", "cloud", true)}${btn("share", "Export", "arrow-up-from-line")}</header>
<input hidden type=file accept="image/*" id=import>
<section id=empty><div class=emblem>${icon("images")}</div><h1>ImagePlayground</h1><p>Choose a photo to start editing.</p>${btn("open", "Import image", "plus")}${btn("browse", "Open projects", "folder")}</section>
<main id=editor hidden>
<section class=canvas>
<div class=bar><select aria-label="Preview output" id=output></select>${btn("undo", "Undo layer change", "undo-2", true)}${btn("redo", "Redo layer change", "redo-2", true)}</div>
<div id=stage><img id=primary alt="Preview"><img id=secondary hidden alt="Comparison"><div id=divider hidden>${icon("chevrons-left-right")}</div></div>
<div class=foot><span id=status role=status></span>${btn("expand", "Full screen", "maximize", true)}</div>
</section>
<aside><nav>${btn("filters", "Filters", "sliders-horizontal")}${btn("stack", "Layers", "layers")}${btn("adjust", "Adjust", "settings-2")}${btn("versus", "Compare", "columns-2")}</nav>
<section id=filtersPane>${Object.entries(groups)
  .map(
    ([g, list]) =>
      `<details ${g === "Light & color" ? "open" : ""}><summary>${g}${icon("chevron-down")}</summary><div class=tools>${Object.entries(
        list,
      )
        .map(([k, v]) =>
          btn(
            k,
            v,
            {
              guided: "kernel",
              lens: "vignette",
              skew: "resize",
              twirl: "rotate",
            }[k] ||
              modes[k]?.[1] ||
              k,
          ),
        )
        .join("")}</div></details>`,
  )
  .join("")}</section>
<section id=stackPane hidden><div id=layers></div></section>
<section id=adjustPane hidden><div id=params></div></section>
<section id=versusPane hidden><h3>Compare with preview</h3><p id=compareHelp hidden>No earlier output shares this aspect ratio.</p><select id=compare aria-label="Compare with"></select><select id=axis aria-label="Divider direction"><option value=vertical>Vertical divider</option><option value=horizontal>Horizontal divider</option></select><input id=split aria-label="Divider position" type=range value=50></section>
</aside></main>
<dialog id=sheet><div class=bar><strong id=heading></strong>${btn("close", "Close", "x", true)}</div>
<section id=libraryPane><select id=projects aria-label="Projects"></select>${btn("new", "Import image", "image-plus")}<div class=pair>${btn("rename", "Rename", "pencil")}${btn("delete-project", "Delete", "trash-2")}</div></section>
<section id=drivePane><p id=cloud-status role=status>Local editing only</p><div class=pair>${btn("sync", "Sync now", "refresh-cw")}${btn("restore", "Restore", "cloud-download")}</div></section>
<section id=exportPane><div class=pair>${btn("export", "Export PNG", "download")}${btn("result", "Save result", "bookmark")}</div><div id=results></div></section>
<section id=labPane hidden></section><section id=guidePane></section><section id=matrixPane></section><p id=message role=alert></p></dialog><div id=notice hidden role=alert></div>`;
