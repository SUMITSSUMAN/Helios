export type BodyId =
  | "sun"
  | "mercury"
  | "venus"
  | "earth"
  | "mars"
  | "jupiter"
  | "saturn"
  | "uranus"
  | "neptune"
  | "pluto";

export type Kind = "Star" | "Terrestrial" | "Gas giant" | "Ice giant" | "Dwarf planet";

export type ViewMode = "orrery" | "scale";

export type Satellite = {
  name: string;
  radius: number;
  orbit: number;
  periodDays: number;
  color: string;
  phase: number;
  textured?: boolean;
};

export type RingSpec = {
  inner: number;
  outer: number;
};

export type BodyDef = {
  id: BodyId;
  name: string;
  kind: Kind;
  blurb: string;
  color: string;
  orbit: number;
  radius: number;
  phase: number;
  periodDays: number;
  spin: number;
  axialTilt: number;
  orbitIncl: number;
  diameter: string;
  distance: string;
  day: string;
  year: string;
  moons: string;
  trueScale: number;
  paradeGap: number;
  roughness: number;
  clouds?: boolean;
  atmosphere?: string;
  atmosphereStrength?: number;
  rings?: RingSpec;
  satellites?: Satellite[];
};

const DEG = Math.PI / 180;

export const SPEEDS = [
  { id: "1", label: "1×", daysPerSec: 2, hint: "2 days / sec" },
  { id: "10", label: "10×", daysPerSec: 20, hint: "20 days / sec" },
  { id: "60", label: "60×", daysPerSec: 120, hint: "about 4 months / sec" },
  { id: "400", label: "400×", daysPerSec: 800, hint: "about 2 years / sec" },
] as const;

export type SpeedId = (typeof SPEEDS)[number]["id"];

export const SPACE = "#07080d";

export const BODIES: BodyDef[] = [
  {
    id: "sun",
    name: "Sun",
    kind: "Star",
    blurb: "A G-type star holding 99.8% of the mass in the system. Everything else is debris in its light.",
    color: "#e4a04a",
    orbit: 0,
    radius: 3.5,
    phase: 0,
    periodDays: 1,
    spin: 0.05,
    axialTilt: 7.25 * DEG,
    orbitIncl: 0,
    diameter: "1.39 million km",
    distance: "Center",
    day: "25 Earth days",
    year: "230 million years",
    moons: "8 planets",
    trueScale: 109.17,
    paradeGap: 0,
    roughness: 1,
  },
  {
    id: "mercury",
    name: "Mercury",
    kind: "Terrestrial",
    blurb: "A scarred, airless world. Days bake the rock and nights drop it into a hard freeze.",
    color: "#b7b1a6",
    orbit: 8.4,
    radius: 0.32,
    phase: 0.55,
    periodDays: 87.97,
    spin: 0.12,
    axialTilt: 0.03,
    orbitIncl: 7 * DEG,
    diameter: "4,879 km",
    distance: "0.39 AU",
    day: "58.6 Earth days",
    year: "88 Earth days",
    moons: "None",
    trueScale: 0.383,
    paradeGap: 8,
    roughness: 0.96,
  },
  {
    id: "venus",
    name: "Venus",
    kind: "Terrestrial",
    blurb: "A runaway greenhouse under sulfuric cloud. Hotter than Mercury, and spinning backwards.",
    color: "#e6d3a1",
    orbit: 11.4,
    radius: 0.56,
    phase: 2.15,
    periodDays: 224.7,
    spin: -0.04,
    axialTilt: 2.6 * DEG,
    orbitIncl: 3.4 * DEG,
    diameter: "12,104 km",
    distance: "0.72 AU",
    day: "243 Earth days",
    year: "225 Earth days",
    moons: "None",
    trueScale: 0.949,
    paradeGap: 2.4,
    roughness: 0.72,
    atmosphere: "#f0ddb0",
    atmosphereStrength: 0.9,
  },
  {
    id: "earth",
    name: "Earth",
    kind: "Terrestrial",
    blurb: "The only world we know that keeps liquid water, weather, and someone to look back.",
    color: "#7eb6d6",
    orbit: 14.8,
    radius: 0.58,
    phase: 3.7,
    periodDays: 365.25,
    spin: 0.32,
    axialTilt: 23.4 * DEG,
    orbitIncl: 0,
    diameter: "12,742 km",
    distance: "1.00 AU",
    day: "24 hours",
    year: "365.25 days",
    moons: "1",
    trueScale: 1,
    paradeGap: 2.6,
    roughness: 0.74,
    clouds: true,
    atmosphere: "#8ec8ef",
    atmosphereStrength: 0.72,
    satellites: [
      {
        name: "Moon",
        radius: 0.16,
        orbit: 1.65,
        periodDays: 27.32,
        color: "#c8c2b6",
        phase: 1.1,
        textured: true,
      },
    ],
  },
  {
    id: "mars",
    name: "Mars",
    kind: "Terrestrial",
    blurb: "A cold iron desert. Olympus Mons is the tallest volcano any planet still carries.",
    color: "#d07a52",
    orbit: 18.6,
    radius: 0.42,
    phase: 5.35,
    periodDays: 686.98,
    spin: 0.3,
    axialTilt: 25.2 * DEG,
    orbitIncl: 1.8 * DEG,
    diameter: "6,779 km",
    distance: "1.52 AU",
    day: "24.6 hours",
    year: "687 Earth days",
    moons: "2",
    trueScale: 0.532,
    paradeGap: 2.2,
    roughness: 0.9,
    atmosphere: "#e39a78",
    atmosphereStrength: 0.32,
  },
  {
    id: "jupiter",
    name: "Jupiter",
    kind: "Gas giant",
    blurb: "A banded giant more massive than the rest of the planets combined. The Great Red Spot is older than telescopes.",
    color: "#d7b08a",
    orbit: 27.8,
    radius: 1.72,
    phase: 1.05,
    periodDays: 4332.6,
    spin: 0.85,
    axialTilt: 3.1 * DEG,
    orbitIncl: 1.3 * DEG,
    diameter: "139,820 km",
    distance: "5.20 AU",
    day: "9.9 hours",
    year: "11.9 Earth years",
    moons: "95",
    trueScale: 11.21,
    paradeGap: 4.5,
    roughness: 0.55,
    atmosphere: "#e7c7a2",
    atmosphereStrength: 0.28,
    satellites: [
      { name: "Io", radius: 0.11, orbit: 2.45, periodDays: 1.77, color: "#e6d2a0", phase: 0.2 },
      { name: "Europa", radius: 0.1, orbit: 2.95, periodDays: 3.55, color: "#ece7da", phase: 1.5 },
      { name: "Ganymede", radius: 0.16, orbit: 3.55, periodDays: 7.15, color: "#b7a48a", phase: 2.6 },
      { name: "Callisto", radius: 0.14, orbit: 4.25, periodDays: 16.69, color: "#8d8478", phase: 4.1 },
    ],
  },
  {
    id: "saturn",
    name: "Saturn",
    kind: "Gas giant",
    blurb: "A pale gold world in a broad ring of ice. The rings are thin enough to vanish when they turn edge-on.",
    color: "#ead7b0",
    orbit: 36,
    radius: 1.45,
    phase: 3.95,
    periodDays: 10759,
    spin: 0.75,
    axialTilt: 26.7 * DEG,
    orbitIncl: 2.5 * DEG,
    diameter: "116,460 km",
    distance: "9.58 AU",
    day: "10.7 hours",
    year: "29.4 Earth years",
    moons: "146",
    trueScale: 9.45,
    paradeGap: 2.2,
    roughness: 0.58,
    atmosphere: "#f3e2c0",
    atmosphereStrength: 0.26,
    rings: { inner: 1.32, outer: 2.28 },
    satellites: [
      { name: "Titan", radius: 0.18, orbit: 4.15, periodDays: 15.95, color: "#e2b56a", phase: 0.7 },
    ],
  },
  {
    id: "uranus",
    name: "Uranus",
    kind: "Ice giant",
    blurb: "An ice giant knocked onto its side. Each season lasts a generation, and the rings roll around with it.",
    color: "#b7e6df",
    orbit: 44.5,
    radius: 1.05,
    phase: 2.45,
    periodDays: 30687,
    spin: 0.48,
    axialTilt: 97.8 * DEG,
    orbitIncl: 0.8 * DEG,
    diameter: "50,724 km",
    distance: "19.2 AU",
    day: "17.2 hours",
    year: "84 Earth years",
    moons: "28",
    trueScale: 4.01,
    paradeGap: 2.4,
    roughness: 0.48,
    atmosphere: "#c9f3ec",
    atmosphereStrength: 0.42,
    rings: { inner: 1.55, outer: 1.95 },
  },
  {
    id: "neptune",
    name: "Neptune",
    kind: "Ice giant",
    blurb: "The windiest planet, a deep blue that Voyager 2 is still the only craft to have visited.",
    color: "#5d86e6",
    orbit: 52.5,
    radius: 1.02,
    phase: 5.85,
    periodDays: 60190,
    spin: 0.52,
    axialTilt: 28.3 * DEG,
    orbitIncl: 1.8 * DEG,
    diameter: "49,244 km",
    distance: "30.1 AU",
    day: "16.1 hours",
    year: "165 Earth years",
    moons: "16",
    trueScale: 3.88,
    paradeGap: 2.6,
    roughness: 0.5,
    atmosphere: "#7aa6ff",
    atmosphereStrength: 0.48,
  },
  {
    id: "pluto",
    name: "Pluto",
    kind: "Dwarf planet",
    blurb: "A dwarf on a tilted, stretched path. The bright heart on its face is a basin of nitrogen ice.",
    color: "#e4cbb6",
    orbit: 61,
    radius: 0.24,
    phase: 0.85,
    periodDays: 90560,
    spin: 0.1,
    axialTilt: 28 * DEG,
    orbitIncl: 17 * DEG,
    diameter: "2,377 km",
    distance: "39.5 AU",
    day: "6.4 Earth days",
    year: "248 Earth years",
    moons: "5",
    trueScale: 0.186,
    paradeGap: 3,
    roughness: 0.9,
  },
];

export const BODY_MAP: Record<BodyId, BodyDef> = Object.fromEntries(
  BODIES.map((body) => [body.id, body]),
) as Record<BodyId, BodyDef>;

export type ParadePlace = { x: number; radius: number };

const EARTH_R = 0.42;

export function paradeLayout() {
  let edge = 0;
  const places = {} as Record<BodyId, ParadePlace>;
  for (const body of BODIES) {
    const radius = Math.max(body.id === "sun" ? 1 : 0.05, body.trueScale * EARTH_R);
    const reach = body.rings ? radius * body.rings.outer : radius;
    const gap = body.id === "sun" ? 0 : body.paradeGap;
    const x = edge + gap + reach;
    places[body.id] = { x, radius };
    edge = x + reach;
  }
  return { places, span: edge };
}

export const PARADE = paradeLayout();

export function formatSimDate(epochMs: number, days: number) {
  const date = new Date(epochMs + days * 86_400_000);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
