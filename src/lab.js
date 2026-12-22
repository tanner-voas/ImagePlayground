const seed = [17, 1, 99999],
  iterations = [12, 1, 50],
  radius = [5, 1, 30],
  centerX = [50, 0, 100],
  centerY = centerX;
// Each numeric rule is [default, inclusive minimum, inclusive maximum].
export const modes = {
  fluid: [
    "Fluid",
    "saturation",
    "Luminance drives a swirling dye field. Tap to place a vortex. Viscosity damps velocity. Pressure reduces compression. Diffusion blends dye. Boundary 0 clamps, 1 wraps.",
    {
      iterations,
      pressure: [60, 0, 100],
      diffusion: [5, 0, 100],
      boundary: [0, 0, 1],
      swirl: [35, -100, 100],
      gravity: [8, -50, 50],
      viscosity: [15, 0, 100],
      turbulence: [20, 0, 100],
      centerX,
      centerY,
    },
  ],
  genes: [
    "Genetics",
    "rgbshift",
    "Choose a donor and select where it wins. Selection 0 highlights, 1 shadows, 2 edges, 3 around tap, 4 everywhere. Cutoff gates selection. Generations spread inherited blocks. Feature 0 RGB, 1 color only, 2 fine texture, 3 broad tone. Crossover 0 blocks, 1 rows, 2 columns.",
    {
      block: [8, 1, 48],
      feature: [0, 0, 3],
      crossover: [0, 0, 2],
      selection: [2, 0, 4],
      cutoff: [100, 0, 255],
      inheritance: [65, 0, 100],
      mutation: [1, 0, 50],
      generations: [4, 0, 40],
      centerX,
      centerY,
      seed,
    },
    1,
  ],
  colony: [
    "Colonies",
    "grain",
    "Bright cells compete with their eight neighbors. Birth needs exactly this many neighbors. Survival uses a minimum and maximum. Mutation flips cells. Density seeds the population. Speed sets travel in pixels. Attraction seeks groups, repulsion avoids crowds. Territory favors similar colors.",
    {
      iterations,
      cutoff: [125, 0, 255],
      density: [45, 1, 100],
      speed: [1, 0, 5],
      attraction: [35, 0, 100],
      repulsion: [65, 0, 100],
      territory: [40, 0, 100],
      birth: [3, 0, 8],
      surviveMin: [2, 0, 8],
      surviveMax: [3, 0, 8],
      mutation: [2, 0, 50],
      trail: [75, 0, 100],
      seed,
    },
  ],
  portal: [
    "Recursion",
    "copy",
    "Tap four corners clockwise from top left. Snap searches nearby color edges. Each inset repeats the whole image. Fade darkens each copy.",
    { depth: [6, 1, 16], fade: [6, 0, 80], search: [6, 0, 20] },
  ],
  rebuild: [
    "Rebuild",
    "sharpen",
    "Fit shapes by minimizing RGB error. More trials compete for each mark. Shape 0 circles, 1 rectangles, 2 triangles.",
    {
      marks: [400, 10, 2000],
      trials: [6, 1, 20],
      size: [16, 2, 45],
      shape: [2, 0, 2],
      opacity: [80, 10, 100],
      seed,
    },
  ],
  matter: [
    "Material",
    "relief",
    "Turn luminance into a relief. Surface 0 chrome, 1 gold, 2 porcelain, 3 lava. Light rotates in degrees. Roughness softens reflections. Refraction bends the input through the relief.",
    {
      surface: [1, 0, 3],
      height: [12, 1, 60],
      light: [225, 0, 360],
      roughness: [25, 0, 100],
      metallicity: [60, 0, 100],
      refraction: [0, 0, 100],
      texture: [20, 0, 100],
    },
  ],
  fractal: [
    "Fractal",
    "rotate",
    "Tap to shift the origin of an iterated complex square. Real and imaginary set the Julia constant in hundredths. Zoom is percent.",
    {
      iterations: [4, 1, 20],
      real: [-72, -150, 150],
      imaginary: [19, -150, 150],
      zoom: [120, 25, 400],
      centerX,
      centerY,
    },
  ],
  tiles: [
    "Mosaic",
    "pixelate",
    "Select up to 24 photos. Tiles match local mean color. Tint corrects palette mismatch. Variety penalizes repeats.",
    { columns: [20, 3, 80], tint: [50, 0, 100], variety: [20, 0, 100] },
    24,
  ],
  spectrum: [
    "Fourier",
    "levels",
    "RGB FFT. View 0 frequency band, 1 log magnitude, 2 phase only, 3 reject band. Low and high are radial bins per image.",
    {
      view: [0, 0, 3],
      low: [4, 0, 181],
      high: [42, 1, 182],
      gain: [120, 1, 400],
    },
  ],
  hybrid: [
    "Hybrid",
    "gaussian-blur",
    "First image supplies broad colors, second supplies fine detail. Align the second with percent offsets and zoom. Radii control smoothing, detail is percent. Swap 1 reverses the frequency roles.",
    {
      baseRadius: radius,
      detailRadius: [3, 1, 30],
      detail: [130, 0, 400],
      offsetX: [0, -50, 50],
      offsetY: [0, -50, 50],
      zoom: [100, 50, 200],
      swap: [0, 0, 1],
    },
    1,
  ],
  localmask: [
    "Adaptive",
    "threshold",
    "Threshold relative to the local mean. Bias shifts the boundary. Invert 1 swaps black and white.",
    { radius, bias: [-4, -100, 100], invert: [0, 0, 1] },
  ],
  cornerscan: [
    "Harris",
    "sobel",
    "Find corner peaks in the gradient structure tensor. Lower sensitivity threshold reveals more. Radius sets neighborhood.",
    { threshold: [6, 1, 100], radius: [2, 1, 8], spacing: [5, 1, 30] },
  ],
  clusters: [
    "K-means",
    "poster",
    "Group similar RGB colors into a learned palette. Iterations refine cluster centers.",
    { colors: [6, 2, 20], iterations: [5, 1, 12], seed },
  ],
  dog: [
    "DoG",
    "contrast",
    "Difference of two Gaussian approximations isolates detail between scales.",
    {
      fine: [1, 1, 15],
      coarse: [6, 2, 30],
      gain: [3, 1, 15],
      absolute: [0, 0, 1],
    },
  ],
};
export const quad = [
  [0.2, 0.2],
  [0.8, 0.2],
  [0.8, 0.8],
  [0.2, 0.8],
];
export function specs(k) {
  return { ...modes[k][3], mix: [1, 0, 1, 0.01] };
}
export function initial(k) {
  return {
    ...Object.fromEntries(Object.entries(specs(k)).map(([a, [v]]) => [a, v])),
    ...(k === "portal" ? { points: structuredClone(quad) } : {}),
  };
}
export function check(k, p, internal = false) {
  const s = specs(k);
  if (
    !p ||
    Object.keys(p).some(
      (a) =>
        !Object.hasOwn(s, a) &&
        !(a === "points" && k === "portal") &&
        !(internal && a === "inputs" && modes[k][4]),
    )
  )
    throw Error("Unexpected profile fields");
  for (const [a, [, lo, hi, step = 1]] of Object.entries(s))
    if (
      !Number.isFinite(p[a]) ||
      p[a] < lo ||
      p[a] > hi ||
      Math.abs(p[a] / step - Math.round(p[a] / step)) > 1e-6
    )
      throw Error("Check " + a);
  if (p.low >= p.high || p.fine >= p.coarse || p.surviveMin > p.surviveMax)
    throw Error("Check lower and upper limits");
  if (
    internal &&
    modes[k][4] &&
    (!Array.isArray(p.inputs) ||
      !p.inputs.length ||
      p.inputs.length > modes[k][4] ||
      p.inputs.some((x) => typeof x !== "string" || !/^[\w-]{1,80}$/.test(x)))
  )
    throw Error("Choose reference photos");
  if (k === "portal") {
    const q = p.points;
    if (
      !Array.isArray(q) ||
      q.length !== 4 ||
      q.some(
        (a) =>
          !Array.isArray(a) ||
          a.length !== 2 ||
          a.some((v) => !Number.isFinite(v) || v < 0 || v > 1),
      ) ||
      q.some(([x, y], i) => {
        const [u, v] = q[(i + 1) % 4],
          [a, b] = q[(i + 2) % 4];
        return (u - x) * (b - y) - (v - y) * (a - x) < 0.0001;
      })
    )
      throw Error("Select four convex corners clockwise");
  }
}
export function parseProfile(k, j) {
  if (!j || j.version !== 1 || j.mode !== k || Object.keys(j).length !== 3)
    throw Error("Expected version 1 profile for " + k);
  check(k, j.settings);
  return j.settings;
}
