import { matrix } from "./geometry.js";
const { min, max, round, hypot, sin, cos, abs } = Math;
export const luminance = (d, i) =>
  0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
export function smooth(a, w, h, r, passes = 1) {
  let b = new Float32Array(a.length);
  for (let pass = 0; pass < passes; pass++)
    for (const vertical of [false, true]) {
      const step = vertical ? w : 1,
        len = vertical ? h : w;
      for (let j = 0; j < (vertical ? w : h); j++) {
        const at = (x) =>
          (vertical ? j : j * w) + step * max(0, min(len - 1, x));
        let sum = 0;
        for (let x = -r; x <= r; x++) sum += a[at(x)];
        for (let x = 0; x < len; x++) {
          b[at(x)] = sum / (2 * r + 1);
          sum += a[at(x + r + 1)] - a[at(x - r)];
        }
      }
      [a, b] = [b, a];
    }
  return a;
}
// In-place radix-2 FFT along rows and columns.
export function fft(a, b, n, sign) {
  for (const stride of [1, n])
    for (let l = 0; l < n; l++) {
      const at = (i) => l * (stride === 1 ? n : 1) + i * stride;
      for (let i = 1, j = 0; i < n; i++) {
        let t = n >> 1;
        while (j & t) {
          j ^= t;
          t >>= 1;
        }
        j ^= t;
        if (i < j)
          for (const v of [a, b]) {
            const temp = v[at(i)];
            v[at(i)] = v[at(j)];
            v[at(j)] = temp;
          }
      }
      for (let m = 1; m < n; m *= 2)
        for (let j = 0; j < m; j++) {
          const x = cos((sign * Math.PI * j) / m),
            y = sin((sign * Math.PI * j) / m);
          for (let i = j; i < n; i += m * 2) {
            const u = at(i),
              v = at(i + m),
              r = a[v] * x - b[v] * y,
              s = a[v] * y + b[v] * x;
            a[v] = a[u] - r;
            b[v] = b[u] - s;
            a[u] += r;
            b[u] += s;
          }
        }
    }
}
export function processPixels(k, p, image, refs = []) {
  const { width: w, height: h, data: d } = image,
    N = w * h,
    O = d.slice(),
    arr = (fn) => {
      const a = new Float32Array(N);
      for (let i = 0; i < N; i++) a[i] = fn(i);
      return a;
    },
    Y = arr((i) => luminance(d, i)),
    idx = (x, y) =>
      max(0, min(w - 1, round(x))) + w * max(0, min(h - 1, round(y))),
    channel = (data, c) => arr((i) => data[4 * i + c]);
  let seed = p.seed;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const gx = arr(
      (i) =>
        Y[idx((i % w) + 1, (i / w) | 0)] - Y[idx((i % w) - 1, (i / w) | 0)],
    ),
    gy = arr((i) => Y[i + w < N ? i + w : i] - Y[i >= w ? i - w : i]);
  const copy = (i, j, a = 1) => {
    for (let c = 0; c < 4; c++) O[i * 4 + c] = d[j * 4 + c] * (c === 3 ? 1 : a);
  };
  if (k === "spectrum" || k === "hybrid") {
    for (let c = 0; c < 3; c++) {
      if (k === "hybrid") {
        const base = channel(p.swap ? refs[0] : d, c),
          detail = channel(p.swap ? d : refs[0], c),
          lo = smooth(base, w, h, p.baseRadius, 3),
          blur = smooth(detail.slice(), w, h, p.detailRadius, 3);
        for (let i = 0; i < N; i++)
          O[i * 4 + c] = lo[i] + ((detail[i] - blur[i]) * p.detail) / 100;
        continue;
      }
      const a = channel(d, c),
        b = new Float32Array(N);
      fft(a, b, w, -1);
      for (let i = 0; i < N; i++) {
        const x = i % w,
          y = (i / w) | 0,
          f = hypot(min(x, w - x), min(y, h - y)),
          mag = hypot(a[i], b[i]);
        if (p.view === 1)
          O[4 * (((x + w / 2) % w) + w * ((y + h / 2) % h)) + c] =
            (Math.log1p(mag) * p.gain) / 6;
        else {
          let scale = (f >= p.low && f <= p.high) !== (p.view === 3) ? 1 : 0;
          if (p.view === 2) scale *= (w * 45) / max(0.001, mag);
          a[i] *= scale;
          b[i] *= scale;
        }
      }
      if (p.view !== 1) {
        fft(a, b, w, 1);
        for (let i = 0; i < N; i++)
          O[i * 4 + c] =
            ((a[i] / N) * p.gain) / 100 +
            (p.view === 2 || (p.view === 0 ? p.low > 0 : p.low === 0)
              ? 128
              : 0);
      }
    }
  } else if (k === "dog" || k === "localmask") {
    const a = smooth(Y.slice(), w, h, p.radius || p.fine, p.radius ? 1 : 3),
      b = p.coarse && smooth(Y.slice(), w, h, p.coarse, 3);
    for (let i = 0; i < N; i++) {
      const t = b ? (a[i] - b[i]) * p.gain : 0,
        v = b
          ? p.absolute
            ? abs(t)
            : 128 + t
          : Y[i] > a[i] + p.bias !== !!p.invert
            ? 255
            : 0;
      O.fill(v, 4 * i, 4 * i + 3);
    }
  } else if (k === "cornerscan") {
    const tensor = (a, b) =>
        smooth(
          arr((i) => a[i] * b[i]),
          w,
          h,
          p.radius,
        ),
      a = tensor(gx, gx),
      b = tensor(gy, gy),
      c = tensor(gx, gy),
      score = arr((i) => a[i] * b[i] - c[i] * c[i] - 0.04 * (a[i] + b[i]) ** 2),
      cut = (score.reduce((a, b) => max(a, b), 0) * p.threshold) / 100;
    const used = new Uint8Array(N);
    for (const i of Array.from(score.keys())
      .filter((i) => score[i] > 0 && score[i] >= cut)
      .sort((i, j) => score[j] - score[i])) {
      if (used[i]) continue;
      const x = i % w,
        y = (i / w) | 0,
        r = p.spacing;
      for (let u = -r; u <= r; u++)
        for (let v = -r; v <= r; v++) used[idx(x + u, y + v)] = 1;
      for (let t = -3; t <= 3; t++)
        for (const j of [idx(x + t, y), idx(x, y + t)])
          O.set([255, 45, 90], j * 4);
    }
  } else if (k === "clusters") {
    const palette = Array.from({ length: p.colors }, (_, j) => {
      const i = 4 * ((rand() * N) | 0);
      return [...d.slice(i, i + 3)];
    });
    for (let n = 0; n < p.iterations; n++) {
      const sums = palette.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < N * 4; i += 4) {
        let best = Infinity,
          id = 0;
        for (let j = 0; j < palette.length; j++) {
          const a = palette[j],
            err =
              (a[0] - d[i]) ** 2 +
              (a[1] - d[i + 1]) ** 2 +
              (a[2] - d[i + 2]) ** 2;
          if (err < best) {
            id = j;
            best = err;
          }
        }
        for (let c = 0; c < 3; c++) sums[id][c] += d[i + c];
        sums[id][3]++;
        O.set(palette[id], i);
      }
      sums.forEach((s, j) => {
        if (s[3]) palette[j] = s.slice(0, 3).map((x) => x / s[3]);
      });
    }
  } else if (k === "genes") {
    // Score the strongest feature in each chromosome, keeping narrow edges selectable.
    const bw = p.crossover === 1 ? w : p.block,
      bh = p.crossover === 2 ? h : p.block,
      W = Math.ceil(w / bw),
      H = Math.ceil(h / bh),
      block = (i) => Math.floor((i % w) / bw) + W * Math.floor(i / w / bh);
    const scores = new Float32Array(W * H);
    for (let i = 0; i < N; i++) {
      const value = [
        Y[i],
        255 - Y[i],
        hypot(gx[i], gy[i]),
        255 -
          510 *
            hypot(
              (i % w) / w - p.centerX / 100,
              ((i / w) | 0) / h - p.centerY / 100,
            ),
        255,
      ][p.selection];
      scores[block(i)] = max(scores[block(i)], value);
    }
    let genes = scores.map(
      (s) => +(s >= p.cutoff && rand() < p.inheritance / 100),
    );
    for (let t = 0; t < p.generations; t++) {
      genes = genes.map((v, i) => {
        if (rand() < p.mutation / 100) return 1 - v;
        if (scores[i] < p.cutoff) return 0;
        const x = i % W,
          y = (i / W) | 0;
        const peer =
          genes[
            min(W - 1, max(0, x + ((rand() * 3) | 0) - 1)) +
              W * min(H - 1, max(0, y + ((rand() * 3) | 0) - 1))
          ];
        return !v && peer && rand() < p.inheritance / 200 ? 1 : v;
      });
    }
    for (let c = 0; c < 3; c++) {
      const donor = channel(refs[0], c),
        blur = p.feature >= 2 ? smooth(donor.slice(), w, h, 4, 3) : null,
        base = p.feature === 3 ? smooth(channel(d, c), w, h, 4, 3) : null;
      for (let i = 0; i < N; i++)
        if (genes[block(i)]) {
          const a = d[4 * i + c],
            b = donor[i];
          O[4 * i + c] =
            p.feature === 0
              ? b
              : p.feature === 1
                ? b + Y[i] - luminance(refs[0], i)
                : p.feature === 2
                  ? a + b - blur[i]
                  : a - base[i] + blur[i];
        }
    }
  } else if (k === "colony") {
    let cells = arr((i) =>
        Y[i] >= p.cutoff && rand() < p.density / 100 ? i + 1 : 0,
      ),
      trail = cells.map((v) => +!!v);
    for (let t = 0; t < p.iterations; t++) {
      const crowd = arr((i) => {
        let count = 0;
        for (let x = -1; x <= 1; x++)
          for (let y = -1; y <= 1; y++)
            if (x || y) count += +!!cells[idx((i % w) + x, ((i / w) | 0) + y)];
        return count;
      });
      const next = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const n = crowd[i],
          alive = cells[i]
            ? n >= p.surviveMin && n <= p.surviveMax
            : n === p.birth;
        if (alive === rand() < p.mutation / 100) continue;
        let id = cells[i] || i + 1,
          j = i,
          score = -Infinity;
        if (p.speed)
          for (let m = 0; m < 4; m++) {
            const v = m
              ? idx(
                  (i % w) + (2 * rand() - 1) * p.speed,
                  ((i / w) | 0) + (2 * rand() - 1) * p.speed,
                )
              : i;
            const fit =
              p.attraction * crowd[v] -
              p.repulsion * max(0, crowd[v] - 3) -
              (p.territory * abs(Y[id - 1] - Y[v])) / 30 +
              rand() * 30;
            if (fit > score) {
              score = fit;
              j = v;
            }
          }
        if (!next[j] || Y[id - 1] > Y[next[j] - 1]) next[j] = id;
      }
      cells = next;
      for (let i = 0; i < N; i++)
        trail[i] = cells[i] ? 1 : (trail[i] * p.trail) / 100;
    }
    for (let i = 0; i < N; i++)
      for (let c = 0; c < 3; c++)
        O[4 * i + c] = cells[i]
          ? d[4 * (cells[i] - 1) + c] * 1.3
          : d[i * 4 + c] * 0.12 + [40, 180, 225][c] * trail[i];
  } else if (k === "fluid") {
    let u = arr(() => 0),
      v = u.slice(),
      x = arr((i) => i % w),
      y = arr((i) => (i / w) | 0);
    for (let t = 0; t < p.iterations; t++) {
      const U = smooth(u.slice(), w, h, 1),
        V = smooth(v.slice(), w, h, 1),
        a = x.slice(),
        b = y.slice();
      for (let i = 0; i < N; i++) {
        const dx = (i % w) - (w * p.centerX) / 100,
          dy = ((i / w) | 0) - (h * p.centerY) / 100,
          f = p.swirl / (60 + hypot(dx, dy)),
          m = p.turbulence / 1500,
          drag = 0.94 - p.viscosity * 0.006;
        u[i] = U[i] * drag - dy * f * 0.04 + gy[i] * m;
        v[i] =
          V[i] * drag + dx * f * 0.04 - gx[i] * m + (p.gravity * Y[i]) / 10000;
      }
      // Approximate projection with four Jacobi pressure iterations.
      const left = (i) => (i % w ? i - 1 : i),
        right = (i) => (i % w < w - 1 ? i + 1 : i),
        up = (i) => (i >= w ? i - w : i),
        down = (i) => (i < N - w ? i + w : i);
      const div = arr(
        (i) => (u[right(i)] - u[left(i)] + v[down(i)] - v[up(i)]) * 0.5,
      );
      let pressure = new Float32Array(N);
      for (let n = 0; n < 4; n++)
        pressure = arr(
          (i) =>
            (pressure[left(i)] +
              pressure[right(i)] +
              pressure[up(i)] +
              pressure[down(i)] -
              div[i]) *
            0.25,
        );
      for (let i = 0; i < N; i++) {
        u[i] -= (p.pressure * (pressure[right(i)] - pressure[left(i)])) / 200;
        v[i] -= (p.pressure * (pressure[down(i)] - pressure[up(i)])) / 200;
        const X = round((i % w) - u[i]),
          Y0 = round(((i / w) | 0) - v[i]),
          j = p.boundary
            ? (((X % w) + w) % w) + w * (((Y0 % h) + h) % h)
            : idx(X, Y0);

        a[i] = x[j];
        b[i] = y[j];
      }
      x = a;
      y = b;
    }
    for (let i = 0; i < N; i++) copy(i, idx(x[i], y[i]));
    if (p.diffusion)
      for (let c = 0; c < 3; c++) {
        const blur = smooth(channel(O, c), w, h, Math.ceil(p.iterations / 12));
        for (let i = 0; i < N; i++)
          O[4 * i + c] += ((blur[i] - O[4 * i + c]) * p.diffusion) / 100;
      }
  } else if (k === "rebuild") {
    O.fill(0);
    for (let i = 0; i < N; i++) O[4 * i + 3] = d[4 * i + 3];
    for (let n = 0; n < p.marks; n++) {
      let best = 0,
        win;
      const r = max(
          1,
          round(((min(w, h) * p.size) / 100) * (1 - n / p.marks) ** 2),
        ),
        alpha = p.opacity / 100;
      for (let t = 0; t < p.trials; t++) {
        const x = (rand() * w) | 0,
          y = (rand() * h) | 0,
          ids = [],
          rgb = [0, 0, 0];
        for (let j = max(-r, -y); j <= min(r, h - y - 1); j++) {
          const span =
            p.shape === 0
              ? Math.sqrt(r * r - j * j) | 0
              : p.shape === 1
                ? r
                : (j + r) >> 1;
          for (let l = max(-span, -x); l <= min(span, w - x - 1); l++) {
            const i = ((j + y) * w + x + l) * 4;
            ids.push(i);
            for (let c = 0; c < 3; c++) rgb[c] += d[i + c];
          }
        }
        const color = rgb.map((v) => v / ids.length);
        let gain = 0;
        for (const i of ids)
          for (let c = 0; c < 3; c++) {
            const e = d[i + c] - O[i + c];
            gain += e * e - (e - alpha * (color[c] - O[i + c])) ** 2;
          }
        if (gain > best) {
          best = gain;
          win = { ids, color };
        }
      }
      if (win)
        for (const i of win.ids)
          for (let c = 0; c < 3; c++)
            O[i + c] += alpha * (win.color[c] - O[i + c]);
    }
  } else if (k === "tiles") {
    const avg = (data, x, y, r, W = w, H = h) => {
      const rgb = [0, 0, 0];
      let count = 0;
      for (let j = y; j < min(H, y + r); j++)
        for (let i = x; i < min(W, x + r); i++) {
          count++;
          for (let c = 0; c < 3; c++) rgb[c] += data[(j * W + i) * 4 + c];
        }
      return rgb.map((v) => v / count);
    };
    const colors = refs.map((a) => avg(a, 0, 0, 64, 64, 64)),
      r = max(1, round(w / p.columns)),
      used = colors.map(() => 0);
    for (let y = 0; y < h; y += r)
      for (let x = 0; x < w; x += r) {
        const color = avg(d, x, y, r);
        let best = Infinity,
          id = 0;
        colors.forEach((a, i) => {
          const err =
            a.reduce((s, v, c) => s + (v - color[c]) ** 2, 0) +
            used[i] * p.variety * 10;
          if (err < best) {
            best = err;
            id = i;
          }
        });
        used[id]++;
        for (let j = 0; j < min(r, h - y); j++)
          for (let i = 0; i < min(r, w - x); i++)
            for (let c = 0; c < 3; c++)
              O[4 * ((y + j) * w + x + i) + c] =
                refs[id][
                  4 * ((((j * 64) / r) | 0) * 64 + (((i * 64) / r) | 0)) + c
                ] +
                ((color[c] - colors[id][c]) * p.tint) / 100;
      }
  } else if (k === "portal") {
    const [a, b, c, e, f, g, l, m] = matrix(p.points);
    for (let i = 0; i < N; i++) {
      let x = ((i % w) + 0.5) / w,
        y = (((i / w) | 0) + 0.5) / h,
        j = 0;
      for (; j < p.depth; j++) {
        const A = a - l * x,
          B = b - m * x,
          C = x - c,
          D = e - l * y,
          E = f - m * y,
          F = y - g,
          T = A * E - B * D;
        const u = (C * E - B * F) / T,
          v = (A * F - D * C) / T;
        if (!(u >= 0 && u <= 1 && v >= 0 && v <= 1)) break;
        x = u;
        y = v;
      }
      copy(i, idx(x * w - 0.5, y * h - 0.5), (1 - p.fade / 100) ** j);
    }
  } else if (k === "fractal") {
    for (let i = 0; i < N; i++) {
      let x = (((i % w) - (w * p.centerX) / 100) * 300) / min(w, h) / p.zoom,
        y =
          ((((i / w) | 0) - (h * p.centerY) / 100) * 300) / min(w, h) / p.zoom;
      for (let j = 0; j < p.iterations; j++) {
        [x, y] = [x * x - y * y + p.real / 100, 2 * x * y + p.imaginary / 100];
        if (x * x + y * y > 4) break;
      }
      copy(
        i,
        idx(
          (0.5 + Math.asin(sin(x)) / Math.PI) * (w - 1),
          (0.5 + Math.asin(sin(y)) / Math.PI) * (h - 1),
        ),
      );
    }
  } else if (k === "matter") {
    const angle = (p.light * Math.PI) / 180;
    for (let i = 0; i < N; i++) {
      const x = (gx[i] * p.height) / 255,
        y = (gy[i] * p.height) / 255,
        z = (1 + x * cos(angle) + y * sin(angle)) / hypot(x, y, 1) / 1.414,
        t = Y[i] / 255;
      const shine = max(0, z) ** (2 + 60 * (1 - p.roughness / 100)),
        v =
          100 +
          90 * z +
          (20 + p.metallicity * 1.7) * shine +
          p.texture * (t - 0.5);
      O.set(
        [
          [v, v, v * 1.1],
          [v * 1.25, v * 0.89, v * 0.35],
          [v * 0.75 + 70, v * 0.8 + 60, v * 0.9 + 45],
          [v * t * 2, v * t ** 3, shine * 65],
        ][p.surface].map(
          (value, c) =>
            value * (1 - p.refraction / 100) +
            (d[
              idx(
                (i % w) + (x * p.refraction) / 10,
                ((i / w) | 0) + (y * p.refraction) / 10,
              ) *
                4 +
                c
            ] *
              p.refraction) /
              100,
        ),
        i * 4,
      );
    }
  } else throw Error("Unknown lab mode");
  d.set(O);
  return image;
}
