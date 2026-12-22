const make = (values, divisor = 1, bias = 0, width = 3) => ({
  width,
  height: values.length / width,
  values,
  divisor,
  bias,
});
export const presets = {
  Identity: make([0, 0, 0, 0, 1, 0, 0, 0, 0]),
  Sharpen: make([0, -1, 0, -1, 5, -1, 0, -1, 0]),
  "Box blur": make(Array(9).fill(1), 9),
  "Gaussian blur": make([1, 2, 1, 2, 4, 2, 1, 2, 1], 16),
  "Edge detection": make([-1, -1, -1, -1, 8, -1, -1, -1, -1]),
  Emboss: make([-2, -1, 0, -1, 0, 1, 0, 1, 2], 1, 128),
  "Sobel X": make([-1, 0, 1, -2, 0, 2, -1, 0, 1], 1, 128),
  "Sobel Y": make([-1, -2, -1, 0, 0, 0, 1, 2, 1], 1, 128),
  "Motion blur": make([1, 1, 1, 1, 1], 5, 0, 5),
};
export function checkKernel({ width, height, values, divisor, bias }) {
  if (![width, height].every((n) => Number.isInteger(n) && n >= 1 && n <= 15))
    throw Error("Use 1–15 rows and columns");
  if (
    !Array.isArray(values) ||
    values.length !== width * height ||
    ![...values, bias, divisor].every(Number.isFinite) ||
    !divisor
  )
    throw Error("Enter valid numbers and a nonzero divisor");
}
export function convolve(d, w, h, p) {
  checkKernel(p);
  const src = d.slice(),
    taps = [];
  p.values.forEach((v, i) => {
    if (v)
      taps.push([
        (i % p.width) - (p.width >> 1),
        Math.floor(i / p.width) - (p.height >> 1),
        v,
      ]);
  });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0,
        g = 0,
        b = 0;
      for (let t = 0; t < taps.length; t++) {
        const a = taps[t],
          j =
            4 *
            (Math.min(h - 1, Math.max(0, y + a[1])) * w +
              Math.min(w - 1, Math.max(0, x + a[0])));
        r += src[j] * a[2];
        g += src[j + 1] * a[2];
        b += src[j + 2] * a[2];
      }
      const i = 4 * (y * w + x);
      d[i] = r / p.divisor + p.bias;
      d[i + 1] = g / p.divisor + p.bias;
      d[i + 2] = b / p.divisor + p.bias;
    }
}
