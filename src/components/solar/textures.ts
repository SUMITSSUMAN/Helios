import * as THREE from "three";

type RGB = [number, number, number];

export type PlanetTextures = {
  mercury: THREE.CanvasTexture;
  venus: THREE.CanvasTexture;
  earth: THREE.CanvasTexture;
  clouds: THREE.CanvasTexture;
  mars: THREE.CanvasTexture;
  jupiter: THREE.CanvasTexture;
  saturn: THREE.CanvasTexture;
  uranus: THREE.CanvasTexture;
  neptune: THREE.CanvasTexture;
  pluto: THREE.CanvasTexture;
  moon: THREE.CanvasTexture;
  saturnRings: THREE.CanvasTexture;
  uranusRings: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix: number, iy: number) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function vnoise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4) {
  let v = 0;
  let a = 0.5;
  let sum = 0;
  for (let i = 0; i < octaves; i++) {
    v += a * vnoise(x, y);
    x = x * 2.03 + 1.7;
    y = y * 2.03 + 9.2;
    sum += a;
    a *= 0.5;
  }
  return v / sum;
}

function ns(lon: number, lat: number, freq: number, octaves = 4) {
  const ang = lon * Math.PI * 2;
  return fbm(Math.cos(ang) * freq + lat * 1.4, Math.sin(ang) * freq + lat * freq * 0.35, octaves);
}

function mix(a: RGB, b: RGB, t: number): RGB {
  const u = t < 0 ? 0 : t > 1 ? 1 : t;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

type PaintFn = (lon: number, lat: number) => [number, number, number, number];

function paint(width: number, height: number, fn: PaintFn) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  const image = ctx.createImageData(width, height);
  const data = image.data;
  for (let y = 0; y < height; y++) {
    const lat = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const lon = x / width;
      const [r, g, b, a] = fn(lon, lat);
      const i = (y * width + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = a;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function textureFrom(canvas: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function solid(color: RGB, alpha = 255): [number, number, number, number] {
  return [color[0], color[1], color[2], alpha];
}

type Blob = { x: number; y: number; rx: number; ry: number; rot: number };

const LAND: Blob[] = [
  { x: 0.2, y: 0.36, rx: 0.078, ry: 0.11, rot: 0.45 },
  { x: 0.15, y: 0.3, rx: 0.04, ry: 0.028, rot: -0.4 },
  { x: 0.3, y: 0.2, rx: 0.03, ry: 0.022, rot: 0.2 },
  { x: 0.28, y: 0.66, rx: 0.042, ry: 0.125, rot: 0.28 },
  { x: 0.49, y: 0.3, rx: 0.038, ry: 0.042, rot: -0.1 },
  { x: 0.52, y: 0.52, rx: 0.062, ry: 0.125, rot: 0.04 },
  { x: 0.67, y: 0.34, rx: 0.13, ry: 0.105, rot: -0.18 },
  { x: 0.8, y: 0.32, rx: 0.035, ry: 0.04, rot: 0.3 },
  { x: 0.84, y: 0.7, rx: 0.048, ry: 0.038, rot: -0.2 },
  { x: 0.57, y: 0.72, rx: 0.012, ry: 0.02, rot: 0.4 },
];

function blob(lon: number, lat: number, b: Blob, n: number) {
  const dx = lon - b.x;
  const dy = lat - b.y;
  const cos = Math.cos(b.rot);
  const sin = Math.sin(b.rot);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  const e = (rx * rx) / (b.rx * b.rx) + (ry * ry) / (b.ry * b.ry);
  return e < 1 + (n - 0.5) * 0.62;
}

function landAt(lon: number, lat: number, n: number) {
  if (lat > 0.9) return true;
  for (const b of LAND) {
    if (blob(lon, lat, b, n)) return true;
  }
  return false;
}

const OCEAN: RGB = [18, 72, 128];
const OCEAN_DEEP: RGB = [8, 36, 78];
const SHELF: RGB = [36, 112, 156];
const GREEN: RGB = [52, 118, 62];
const FOREST: RGB = [28, 86, 48];
const DRY: RGB = [138, 128, 72];
const SAND: RGB = [186, 156, 96];
const ICE: RGB = [226, 236, 240];
const ROCK: RGB = [92, 86, 64];

function earthPixel(lon: number, lat: number): [number, number, number, number] {
  const n = ns(lon, lat, 3.1, 5);
  const n2 = ns(lon + 0.17, lat, 7.5, 3);
  if (lat < 0.075 || lat > 0.925) return solid(mix(ICE, [190, 210, 220], n2));
  const land = landAt(lon, lat, n);
  if (!land) {
    const shore = landAt(lon, lat, n) === false && landAt(lon, lat + 0.012, n * 0.2);
    const water = mix(OCEAN_DEEP, OCEAN, n);
    return solid(shore ? mix(water, SHELF, 0.65) : water);
  }
  if (lat < 0.16 || lat > 0.86) return solid(mix(ICE, [198, 214, 206], n2));
  const sahara = lon > 0.46 && lon < 0.58 && lat > 0.4 && lat < 0.5;
  const arabia = lon > 0.58 && lon < 0.7 && lat > 0.36 && lat < 0.48;
  const outback = lon > 0.78 && lon < 0.9 && lat > 0.62 && lat < 0.78;
  if ((sahara || arabia || outback) && n2 > 0.32) return solid(mix(SAND, DRY, n));
  if (lat > 0.42 && lat < 0.62 && n < 0.62) return solid(mix(FOREST, GREEN, n2));
  if (n2 > 0.66) return solid(mix(DRY, ROCK, n));
  return solid(mix(GREEN, [86, 132, 64], n2));
}

function cloudPixel(lon: number, lat: number): [number, number, number, number] {
  const n = ns(lon, lat, 3.4, 5);
  const streak = Math.sin(lat * 46 + ns(lon, lat, 1.4, 2) * 4) * 0.08;
  const polar = lat < 0.08 || lat > 0.92 ? 0.18 : 0;
  const v = n + streak + polar;
  if (v < 0.56) return [255, 255, 255, 0];
  const alpha = Math.round(clamp01((v - 0.56) * 3.1) * 210);
  const shade = 230 + Math.round(n * 25);
  return [shade, shade, shade, alpha];
}

type Crater = { lon: number; lat: number; r: number };

function craters(seed: number, count: number, minR: number, maxR: number): Crater[] {
  const rand = mulberry32(seed);
  const list: Crater[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      lon: rand(),
      lat: 0.06 + rand() * 0.88,
      r: minR + rand() * (maxR - minR),
    });
  }
  return list;
}

function angDist(lon: number, lat: number, c: Crater) {
  let dx = Math.abs(lon - c.lon);
  if (dx > 0.5) dx = 1 - dx;
  dx *= Math.PI * 2 * Math.max(0.25, Math.cos((lat - 0.5) * Math.PI));
  const dy = (lat - c.lat) * Math.PI;
  return Math.hypot(dx, dy);
}

const MERCURY_CRATERS = craters(3, 90, 0.012, 0.07);
const MOON_CRATERS = craters(9, 80, 0.015, 0.08);

function cratered(lon: number, lat: number, base: RGB, dark: RGB, list: Crater[], n: number) {
  let col = mix(base, dark, n);
  for (const c of list) {
    const d = angDist(lon, lat, c);
    if (d < c.r) {
      const rim = d > c.r * 0.72;
      col = rim ? mix(col, [168, 164, 156], 0.55) : mix(col, [78, 76, 72], 0.45);
      break;
    }
  }
  return solid(col);
}

function banded(
  lon: number,
  lat: number,
  palette: RGB[],
  freq: number,
  spot?: { lon: number; lat: number; color: RGB },
) {
  const y = (lat - 0.5) * 2;
  const n = ns(lon, lat, 2.2, 4);
  const wave = Math.sin(y * freq + n * 3.2);
  const index = clamp01(wave * 0.5 + 0.5);
  const i = Math.min(palette.length - 2, Math.floor(index * (palette.length - 1)));
  const local = index * (palette.length - 1) - i;
  let col = mix(palette[i]!, palette[i + 1]!, local);
  col = mix(col, palette[0]!, Math.abs(y) > 0.82 ? 0.35 : 0);
  if (Math.abs(y) < 0.06) col = mix(col, [244, 236, 220], 0.45);
  if (spot) {
    let dx = Math.abs(lon - spot.lon);
    if (dx > 0.5) dx = 1 - dx;
    const dy = lat - spot.lat;
    const e = (dx * dx) / 0.0026 + (dy * dy) / 0.00115;
    if (e < 1) col = mix(spot.color, [96, 36, 28], e);
  }
  col = mix(col, [255, 255, 255], (n - 0.5) * 0.08);
  return solid(col);
}

function marsPixel(lon: number, lat: number): [number, number, number, number] {
  const n = ns(lon, lat, 3.2, 5);
  const n2 = ns(lon, lat, 8, 2);
  if (lat < 0.08 || lat > 0.92) return solid(mix([236, 230, 226], [196, 168, 156], n));
  const rust: RGB = [176, 92, 58];
  const dark: RGB = [110, 52, 40];
  const dust: RGB = [214, 150, 104];
  let col = mix(dark, rust, n);
  if (n2 > 0.62) col = mix(col, dust, 0.55);
  return solid(col);
}

function plutoPixel(lon: number, lat: number): [number, number, number, number] {
  const n = ns(lon, lat, 4, 4);
  const base = mix([214, 176, 150], [150, 108, 96], n);
  const dx = lon - 0.36;
  const dy = lat - 0.58;
  const lobeL = ((dx + 0.035) ** 2) / 0.0032 + ((dy + 0.02) ** 2) / 0.0042;
  const lobeR = ((dx - 0.04) ** 2) / 0.0034 + ((dy + 0.015) ** 2) / 0.004;
  const point = dy > 0 && dy < 0.09 && Math.abs(dx) < (0.09 - dy) * 0.85;
  if (lobeL < 1 || lobeR < 1 || point) {
    return solid(mix([244, 228, 214], [210, 186, 170], n));
  }
  return solid(base);
}

function venusPixel(lon: number, lat: number): [number, number, number, number] {
  const n = ns(lon, lat, 2.4, 4);
  const bands = Math.sin(lat * 36 + n * 5.5 + lon * 4);
  const cream: RGB = [236, 214, 164];
  const gold: RGB = [196, 156, 92];
  const pale: RGB = [248, 236, 206];
  let col = mix(gold, cream, bands * 0.5 + 0.5);
  col = mix(col, pale, clamp01(n - 0.35));
  return solid(col);
}

function smoothIce(lon: number, lat: number, a: RGB, b: RGB, freq: number) {
  const n = ns(lon, lat, 2.5, 3);
  const band = Math.sin((lat - 0.5) * freq + n) * 0.5 + 0.5;
  return solid(mix(a, b, band * 0.35 + n * 0.25));
}

function ringTexture(seed: number, innerRatio: number, tint: string, bands: { from: number; to: number; alpha: number; color: string }[]) {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const rand = mulberry32(seed);
  const cx = size / 2;
  const outer = size / 2 - 2;
  const inner = innerRatio * outer;
  const span = outer - inner;
  for (let i = 0; i < 260; i++) {
    const t = i / 260;
    const r0 = inner + span * (t * 0.985);
    const r1 = r0 + span / 200;
    const band = bands.find((item) => t >= item.from && t < item.to) ?? bands[bands.length - 1]!;
    const alpha = band.alpha * (0.75 + rand() * 0.35);
    ctx.beginPath();
    ctx.arc(cx, cx, Math.max(1, r1), 0, Math.PI * 2);
    ctx.arc(cx, cx, Math.max(0.4, r0), 0, Math.PI * 2, true);
    ctx.fillStyle = `rgba(${band.color},${alpha})`;
    ctx.fill("evenodd");
  }
  void tint;
  return textureFrom(canvas);
}

function glowTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255, 244, 220, 1)");
  g.addColorStop(0.16, "rgba(255, 196, 90, 0.85)");
  g.addColorStop(0.38, "rgba(255, 120, 30, 0.22)");
  g.addColorStop(1, "rgba(255, 80, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = textureFrom(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return tex;
}

const JUPITER: RGB[] = [
  [92, 58, 40],
  [176, 104, 62],
  [232, 206, 164],
  [150, 86, 52],
  [236, 214, 176],
  [112, 68, 44],
];

const SATURN_BANDS: RGB[] = [
  [176, 150, 112],
  [228, 206, 164],
  [196, 170, 128],
  [236, 220, 186],
  [168, 146, 114],
];

export function createPlanetTextures(): PlanetTextures {
  return {
    mercury: textureFrom(paint(512, 256, (lon, lat) => cratered(lon, lat, [148, 142, 132], [96, 92, 86], MERCURY_CRATERS, ns(lon, lat, 5, 3)))),
    venus: textureFrom(paint(512, 256, venusPixel)),
    earth: textureFrom(paint(768, 384, earthPixel)),
    clouds: textureFrom(paint(768, 384, cloudPixel)),
    mars: textureFrom(paint(512, 256, marsPixel)),
    jupiter: textureFrom(
      paint(768, 384, (lon, lat) => banded(lon, lat, JUPITER, 26, { lon: 0.62, lat: 0.62, color: [176, 64, 42] })),
    ),
    saturn: textureFrom(paint(640, 320, (lon, lat) => banded(lon, lat, SATURN_BANDS, 18))),
    uranus: textureFrom(paint(512, 256, (lon, lat) => smoothIce(lon, lat, [150, 214, 206], [214, 242, 236], 14))),
    neptune: textureFrom(paint(512, 256, (lon, lat) => {
      const base = smoothIce(lon, lat, [28, 62, 150], [72, 120, 210], 16);
      let dx = Math.abs(lon - 0.7);
      if (dx > 0.5) dx = 1 - dx;
      const e = (dx * dx) / 0.0018 + ((lat - 0.42) ** 2) / 0.0011;
      if (e < 1) return solid(mix([18, 32, 72], [40, 70, 130], e));
      return base;
    })),
    pluto: textureFrom(paint(512, 256, plutoPixel)),
    moon: textureFrom(
      paint(512, 256, (lon, lat) => {
        const maria = ns(lon + 0.3, lat, 2.2, 3) < 0.42;
        const base: RGB = maria ? [92, 92, 96] : [168, 164, 156];
        const dark: RGB = maria ? [60, 60, 66] : [120, 116, 110];
        return cratered(lon, lat, base, dark, MOON_CRATERS, ns(lon, lat, 6, 2));
      }),
    ),
    saturnRings: ringTexture(11, 1.32 / 2.28, "210, 190, 150", [
      { from: 0, to: 0.16, alpha: 0.28, color: "150, 132, 108" },
      { from: 0.16, to: 0.5, alpha: 0.82, color: "236, 220, 186" },
      { from: 0.5, to: 0.58, alpha: 0.05, color: "40, 36, 30" },
      { from: 0.58, to: 0.86, alpha: 0.62, color: "214, 192, 156" },
      { from: 0.86, to: 0.9, alpha: 0.08, color: "60, 50, 40" },
      { from: 0.9, to: 1, alpha: 0.22, color: "180, 164, 140" },
    ]),
    uranusRings: ringTexture(21, 1.55 / 1.95, "170, 196, 200", [
      { from: 0, to: 0.35, alpha: 0.05, color: "80, 100, 110" },
      { from: 0.35, to: 0.55, alpha: 0.45, color: "186, 206, 208" },
      { from: 0.55, to: 0.7, alpha: 0.08, color: "40, 50, 60" },
      { from: 0.7, to: 0.88, alpha: 0.32, color: "160, 184, 190" },
      { from: 0.88, to: 1, alpha: 0.12, color: "140, 160, 170" },
    ]),
    glow: glowTexture(),
  };
}

const labelCache = new Map<string, THREE.CanvasTexture>();

export function labelTexture(name: string, selected: boolean, epoch = 0) {
  const key = `${epoch}:${name}:${selected ? "1" : "0"}`;
  const cached = labelCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.clearRect(0, 0, 1024, 256);
  ctx.font = "500 120px Outfit, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = selected ? "#f0d7b0" : "#ebe7dc";
  ctx.fillText(name, 512, 128);
  const tex = textureFrom(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  labelCache.set(key, tex);
  return tex;
}
