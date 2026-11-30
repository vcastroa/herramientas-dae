// Utilidades de color: conversión HEX ↔ OKLCH (espacio perceptual), mapeo a gama sRGB
// y contraste WCAG. Sin dependencias.

export function normalizarHex(valor) {
  if (!valor) return null;
  let s = String(valor).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((x) => x + x).join('');
  return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toLowerCase() : null;
}

export function hexARgb(hex) {
  const n = parseInt(normalizarHex(hex).slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbTexto(hex) {
  return hexARgb(hex).join(', ');
}

const aLineal = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const aSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function linealAOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

function oklabALineal(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}

const oklchALineal = (l, c, h) => {
  const r = (h * Math.PI) / 180;
  return oklabALineal(l, c * Math.cos(r), c * Math.sin(r));
};
const enGama = (lin) => lin.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** HEX → { l: 0–1, c: croma, h: 0–360 } */
export function hexAOklch(hex) {
  const [L, a, b] = linealAOklab(hexARgb(hex).map(aLineal));
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c: Math.hypot(a, b), h };
}

/** OKLCH → HEX. Si el color cae fuera de sRGB, reduce el croma manteniendo luz y tono. */
export function oklchAHex(l, c, h) {
  l = Math.min(Math.max(l, 0), 1);
  c = Math.max(c, 0);
  h = ((h % 360) + 360) % 360;
  let lin = oklchALineal(l, c, h);
  if (!enGama(lin)) {
    let bajo = 0, alto = c;
    for (let i = 0; i < 24; i++) {
      const medio = (bajo + alto) / 2;
      if (enGama(oklchALineal(l, medio, h))) bajo = medio; else alto = medio;
    }
    lin = oklchALineal(l, bajo, h);
  }
  return '#' + lin
    .map((v) => Math.round(Math.min(Math.max(aSrgb(Math.min(Math.max(v, 0), 1)), 0), 1) * 255).toString(16).padStart(2, '0'))
    .join('');
}

export function luminancia(hex) {
  const [r, g, b] = hexARgb(hex).map(aLineal);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razón de contraste WCAG 2 entre dos colores (1 a 21). */
export function contraste(a, b) {
  const x = luminancia(a), y = luminancia(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Blanco o casi negro, el que contraste más sobre el color dado. */
export function tintaSobre(hex) {
  return contraste(hex, '#ffffff') >= contraste(hex, '#111111') ? '#ffffff' : '#111111';
}

/** HEX → [L, a, b] en OKLab. */
export function hexAOklab(hex) {
  return linealAOklab(hexARgb(hex).map(aLineal));
}

/** OKLab → HEX (ajustado a la gama sRGB conservando luz y tono). */
export function oklabAHex(L, a, b) {
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return oklchAHex(L, Math.hypot(a, b), h);
}

/** Distancia perceptual entre dos colores (OKLab). Bajo 0,05 cuesta distinguirlos. */
export function distancia(x, y) {
  const a = hexAOklab(x), b = hexAOklab(y);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

// Simulación de daltonismo (Viénot, Brettel y Mollon, 1999) sobre RGB lineal.
const DALTONISMO = {
  protanopia: [[0.11238, 0.88762, 0], [0.11238, 0.88762, 0], [0.00401, -0.00401, 1]],
  deuteranopia: [[0.29275, 0.70725, 0], [0.29275, 0.70725, 0], [-0.02234, 0.02234, 1]],
};

/** Cómo vería el color una persona con protanopia o deuteranopia. */
export function simularDaltonismo(hex, tipo) {
  const m = DALTONISMO[tipo];
  const [r, g, b] = hexARgb(hex).map(aLineal);
  return '#' + m
    .map((f) => f[0] * r + f[1] * g + f[2] * b)
    .map((v) => Math.round(Math.min(Math.max(aSrgb(Math.min(Math.max(v, 0), 1)), 0), 1) * 255).toString(16).padStart(2, '0'))
    .join('');
}
