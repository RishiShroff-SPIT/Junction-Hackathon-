export const ZONES = ["Hingna MIDC", "MIHAN", "Butibori MIDC"] as const;

export const ZONE_DISTANCES: number[][] = [
  [0, 12, 24],
  [12, 0, 15],
  [24, 15, 0],
];

export const SUPPLIER_TYPES = ["Dealer", "Factory", "Repair shop"] as const;

export const STATUS_NAMES = [
  "Seeking stock",
  "Awaiting supplier",
  "Pickup offered",
  "Reserved",
  "Collected",
  "Cancelled",
] as const;

export const URGENT_DEADLINES = [
  "30 minutes",
  "1 hour",
  "2 hours",
  "Today",
] as const;

export interface CategoryMeta {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  code: string;
  tagline: string;
  description: string;
  specs: string;
  standardSeries: string;
  image: string;
  spritePos?: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 4,
    slug: "electrical-parts",
    name: "Electrical Parts",
    shortName: "Electrical",
    code: "PR-CAT-04 · 240V–415V",
    tagline: "Contactors, MCBs, SMPS & DIN relays",
    description:
      "Panel switchgear, motor starters, control relays, and 24V power supplies stocked by MIDC electrical dealers and maintenance stores.",
    specs: "IEC 60947 · DIN RAIL · IP20/IP65",
    standardSeries: "3RT20 · C60N · MY4N · NDR-120",
    image: "/images/categories/electrical.jpg",
  },
  {
    id: 5,
    slug: "screws-and-nuts",
    name: "Screws & Nuts",
    shortName: "Fasteners",
    code: "PR-CAT-05 · M4–M24 SS304",
    tagline: "Hex bolts, Allen cap screws & locknuts",
    description:
      "High-tensile Grade 12.9 socket screws, SS304 hex bolts, nyloc locknuts, and machine base anchors ready for urgent line restarts.",
    specs: "DIN 933 · DIN 912 · A2-70 / 12.9",
    standardSeries: "M8–M24 · NYLOC · ANCHOR",
    image: "/images/categories/fasteners.jpg",
  },
  {
    id: 0,
    slug: "bearings",
    name: "Bearings",
    shortName: "Bearings",
    code: "PR-CAT-00 · SKF / FAG / NTN",
    tagline: "Deep groove, pillow block & motor bearings",
    description:
      "Sealed ball bearings, cast-iron pillow block units, and high-RPM shielded motor bearings available within minutes across Nagpur.",
    specs: "ISO 15 · C3 CLEARANCE · 2RS / ZZ",
    standardSeries: "6205-2RSH · UCP206 · 6308ZZ",
    image: "/gear.png",
    spritePos: "0% 0%",
  },
  {
    id: 1,
    slug: "sensors",
    name: "Sensors & Automation",
    shortName: "Sensors",
    code: "PR-CAT-01 · 10–30V DC PNP",
    tagline: "Inductive proximity, photoelectric & RTDs",
    description:
      "M12/M18 inductive proximity switches, IP67 photoelectric sensors, and PT100 temperature probes for CNC and packaging lines.",
    specs: "PNP NO · IP67 · M12 CONNECTOR",
    standardSeries: "LJ12A3 · WL12G · PT100",
    image: "/images/categories/sensors-belts.jpg",
    spritePos: "100% 0%",
  },
  {
    id: 2,
    slug: "belts-and-drives",
    name: "Belts & Drives",
    shortName: "Belts",
    code: "PR-CAT-02 · HTD 5M / SPZ",
    tagline: "Timing belts, wedge V-belts & couplings",
    description:
      "Fiberglass-reinforced HTD timing belts, oil-resistant wedge V-belts, and flexible jaw coupling spiders for conveyors and presses.",
    specs: "HTD 5M · SPZ WEDGE · NBR SPIDER",
    standardSeries: "HTD-5M-750 · SPZ-1250 · L095",
    image: "/images/categories/sensors-belts.jpg",
    spritePos: "0% 100%",
  },
  {
    id: 3,
    slug: "valves-and-pneumatics",
    name: "Valves & Fittings",
    shortName: "Valves",
    code: "PR-CAT-03 · 1/4\"–2\" BSP",
    tagline: "Brass ball valves, solenoids & check valves",
    description:
      "PN40 heavy brass ball valves, 5/2 pneumatic solenoid manifolds, and SS316 non-return check valves from nearby repair shops.",
    specs: "BSP / NPT · PN40 · VITON / PTFE",
    standardSeries: "BV-075 · VUVS-M52 · NRV-316",
    image: "/images/categories/valves.jpg",
    spritePos: "100% 100%",
  },
  {
    id: 6,
    slug: "hydraulics-and-seals",
    name: "Hydraulics & Seals",
    shortName: "Hydraulics",
    code: "PR-CAT-06 · NBR / VITON",
    tagline: "Oil seals, O-ring kits & R2AT hoses",
    description:
      "Double-lip FKM shaft seals, metric hydraulic O-ring assortments, and crimped high-pressure R2AT hoses for press and molding units.",
    specs: "330 BAR · FKM / NBR70 · JIC ENDS",
    standardSeries: "TC-35-52 · ORING-419 · R2AT",
    image: "/images/categories/valves.jpg",
  },
];

export const CATEGORY_NAMES = [
  "Bearings",
  "Sensors",
  "Belts",
  "Valves",
  "Electrical Parts",
  "Screws & Nuts",
  "Hydraulics & Seals",
  "Other",
] as const;

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getCategoryById(id: number): CategoryMeta {
  return (
    CATEGORIES.find((c) => c.id === id) ?? {
      id: 7,
      slug: "other",
      name: "Other Spares",
      shortName: "Other",
      code: "PR-CAT-07 · GENERAL",
      tagline: "Custom & general plant consumables",
      description: "General spares and workshop consumables uploaded from factory registers.",
      specs: "PLANT STORE · VERIFIED",
      standardSeries: "CUSTOM SKU",
      image: "/gear.png",
    }
  );
}

export interface PartItem {
  id: string;
  name: string;
  code: string;
  shop: string;
  spec: string;
  zone: number;
  cat: number;
  type: number;
  mins: number;
  price: number;
  km: number;
  qty: number;
  revision: number;
  mine: boolean;
}

export interface OrderItem {
  key: string;
  id: string | null;
  state: number;
  qty: number;
  updated: number;
  incoming: boolean;
  name: string;
  code: string;
  zone: number;
  time: number;
  company: string;
  shop?: string;
  point?: string;
  price?: number;
  mins?: number;
  revision?: number;
  deadline?: number;
}

export interface RelayUser {
  id: string;
  login: string;
  role: "buyer" | "supplier";
  company: string;
  seen: number;
}

export interface RelayState {
  me: RelayUser | null;
  parts: PartItem[];
  orders: OrderItem[];
  saved: string[];
}

export interface CartEntry {
  partId: string;
  qty: number;
  addedAt: number;
}

export function calcDistanceKm(part: Pick<PartItem, "km" | "zone">, userZone: number): number {
  const clusterGap = ZONE_DISTANCES[userZone]?.[part.zone] ?? 0;
  return Number((part.km + clusterGap).toFixed(1));
}

export function calcEtaMins(part: Pick<PartItem, "km" | "zone" | "mins">, userZone: number): number {
  const totalKm = calcDistanceKm(part, userZone);
  return part.mins + Math.round((totalKm - part.km) * 2);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function near(a: string, b: string): boolean {
  if (a.length < 4 || /\d/.test(a + b) || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      if (++d > 1) return false;
      if (a.length >= b.length) i++;
      if (b.length >= a.length) j++;
    }
  }
  return true;
}

export function matchesQuery(p: PartItem, q: string): boolean {
  const trimmed = q.trim();
  if (!trimmed) return true;
  const catName = CATEGORY_NAMES[p.cat] ?? "Other";
  const s = [p.name, p.code, p.shop, catName, p.spec].join(" ").toLowerCase();
  const words = s.split(/[^a-z0-9]+/);
  const nq = norm(trimmed);
  if (nq && norm(s).includes(nq)) return true;
  return trimmed
    .toLowerCase()
    .split(/\s+/)
    .every((w) => {
      const t = norm(w);
      return Boolean(t && (norm(s).includes(t) || words.some((x) => near(t, x))));
    });
}
