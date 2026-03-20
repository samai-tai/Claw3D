import type {
  OfficeAgent,
  OfficeCatAppearance,
} from "@/features/retro-office/core/types";
import { GARFIELD_COMPANION } from "@/lib/office/garfield";

export const CAT_NAMES_MARKDOWN_PATH = "/data/cat-names.md";
export const CAT_AGENT_ID_PREFIX = "garfield-cat";
export const CAT_COLONY_TEST_MODE = true;
export const CAT_MAX_NAME_CHARS = 20;

export type CatColonySpawnSettings = {
  minIntervalMs: number;
  maxIntervalMs: number;
  maxSpawnedCats: number;
  maxSpawnedCatsPerDay: number | null;
};

export const CAT_COLONY_TEST_SETTINGS: CatColonySpawnSettings = {
  minIntervalMs: 30_000,
  maxIntervalMs: 60_000,
  maxSpawnedCats: 11,
  maxSpawnedCatsPerDay: null,
};

export const CAT_COLONY_PRODUCTION_SETTINGS: CatColonySpawnSettings = {
  minIntervalMs: 30 * 60_000,
  maxIntervalMs: 60 * 60_000,
  maxSpawnedCats: 15,
  maxSpawnedCatsPerDay: 15,
};

const CAT_BASE_COAT_COLORS = [
  "#d0831f",
  "#2f2b2a",
  "#d8d4cd",
  "#8c6a4a",
  "#6c6f78",
  "#3a2418",
  "#efe8dd",
];

const CAT_ACCENT_COAT_COLORS = [
  "#f6c87b",
  "#b2b6be",
  "#f5efe7",
  "#5a3e29",
  "#1e1e1e",
  "#c9a27d",
  "#7f5635",
];

const CAT_EYE_COLORS = [
  "#5d3a1a",
  "#1d1d1d",
  "#7aa9ff",
  "#9cc6ff",
  "#4a2b12",
  "#23201f",
];

const CAT_PATTERNS: OfficeCatAppearance["pattern"][] = [
  "solid",
  "patchy",
  "spotted",
  "tabby",
];

const CAT_FUR_LENGTHS: OfficeCatAppearance["furLength"][] = ["short", "long"];

const FALLBACK_FUNNY_CAT_NAMES = [
  "Chairman Meow",
  "Purrlock Holmes",
  "Meowrio",
  "Whisker Biscuit",
  "Sir Pounce",
  "Tiny Roar",
  "Biscotti Beans",
  "Captain Floof",
  "Miso Zoomies",
  "Nugget Thunder",
  "Purrito",
  "Cheddar Paw",
] as const;

const randomInRangeInclusive = (min: number, max: number): number => {
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  return low + Math.floor(Math.random() * (high - low + 1));
};

const pickRandom = <T>(items: readonly T[], fallback: T): T => {
  if (!Array.isArray(items) || items.length === 0) return fallback;
  return items[Math.floor(Math.random() * items.length)] ?? fallback;
};

export const getCatColonySpawnSettings = (
  testMode = CAT_COLONY_TEST_MODE,
): CatColonySpawnSettings =>
  testMode ? CAT_COLONY_TEST_SETTINGS : CAT_COLONY_PRODUCTION_SETTINGS;

export const randomCatSpawnIntervalMs = (
  settings = getCatColonySpawnSettings(),
): number =>
  randomInRangeInclusive(settings.minIntervalMs, settings.maxIntervalMs);

export const randomCatActivityMultiplier = (): number => {
  const raw = 0.5 + Math.random();
  return Math.round(raw * 100) / 100;
};

export const randomCatAppearance = (): OfficeCatAppearance => {
  const base = pickRandom(CAT_BASE_COAT_COLORS, "#d0831f");
  let accent = pickRandom(CAT_ACCENT_COAT_COLORS, "#f6c87b");
  if (accent.toLowerCase() === base.toLowerCase()) {
    accent = pickRandom(CAT_ACCENT_COAT_COLORS.slice(1), "#f6c87b");
  }
  return {
    baseCoatColor: base,
    accentCoatColor: accent,
    eyeColor: pickRandom(CAT_EYE_COLORS, "#4a2b12"),
    pattern: pickRandom(CAT_PATTERNS, "solid"),
    furLength: pickRandom(CAT_FUR_LENGTHS, "short"),
  };
};

export const buildGarfieldCompanionAgent = (): OfficeAgent => ({
  id: GARFIELD_COMPANION.agentId,
  name: GARFIELD_COMPANION.name,
  status: "idle",
  color: GARFIELD_COMPANION.color,
  item: GARFIELD_COMPANION.item,
  avatarKind: GARFIELD_COMPANION.avatarKind,
  activityMultiplier: 1,
  catAppearance: {
    baseCoatColor: "#d0831f",
    accentCoatColor: "#f6c87b",
    eyeColor: "#4a2b12",
    pattern: "tabby",
    furLength: "short",
  },
});

export const buildCompanionCatAgent = (params: {
  id: string;
  name: string;
  appearance?: OfficeCatAppearance;
  activityMultiplier?: number;
}): OfficeAgent => {
  const appearance = params.appearance ?? randomCatAppearance();
  return {
    id: params.id,
    name: params.name,
    status: "idle",
    color: appearance.baseCoatColor,
    item: GARFIELD_COMPANION.item,
    avatarKind: "cat",
    activityMultiplier: params.activityMultiplier ?? randomCatActivityMultiplier(),
    catAppearance: appearance,
  };
};

const normalizeCatName = (value: string): string => {
  const normalized = value.replace(/\s+/g, " ").trim();
  const stripped = normalized.replace(/^["'`]+|["'`]+$/g, "");
  if (stripped.length <= CAT_MAX_NAME_CHARS) return stripped;
  const clipped = stripped.slice(0, CAT_MAX_NAME_CHARS - 3).trimEnd();
  return `${clipped}...`;
};

const isLikelyCatName = (value: string): boolean => {
  if (!value) return false;
  if (value.length < 2 || value.length > 42) return false;
  if (!/[a-z]/i.test(value)) return false;
  if (/^#+\s*/.test(value)) return false;
  if (/^name$/i.test(value)) return false;
  if (/^\|/.test(value)) return false;
  return true;
};

export const parseCatNamesMarkdown = (markdown: string): string[] => {
  if (!markdown.trim()) return [...FALLBACK_FUNNY_CAT_NAMES];
  const names: string[] = [];
  const seen = new Set<string>();
  const lines = markdown.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const bulletMatch = line.match(/^(?:[-*+]|\d+\.)\s+(.+)$/);
    if (!bulletMatch) continue;
    const normalized = normalizeCatName(bulletMatch[1] ?? "");
    if (!isLikelyCatName(normalized)) continue;
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(normalized);
  }
  if (names.length > 0) return names;
  return [...FALLBACK_FUNNY_CAT_NAMES];
};

export const pickRandomCatName = (
  names: readonly string[],
  usedNames: Set<string>,
): string => {
  const normalizedPool = names
    .map((value) => normalizeCatName(value))
    .filter(Boolean);
  const available = normalizedPool.filter(
    (candidate) => !usedNames.has(candidate.toLowerCase()),
  );
  const source = available.length > 0 ? available : normalizedPool;
  const fallback = FALLBACK_FUNNY_CAT_NAMES[
    randomInRangeInclusive(0, FALLBACK_FUNNY_CAT_NAMES.length - 1)
  ];
  const selected = pickRandom(source, fallback);
  const selectedKey = selected.toLowerCase();
  if (!usedNames.has(selectedKey)) {
    usedNames.add(selectedKey);
    return selected;
  }
  let suffix = 2;
  while (suffix < 10_000) {
    const suffixText = ` ${suffix}`;
    const maxBaseLength = Math.max(
      1,
      CAT_MAX_NAME_CHARS - suffixText.length,
    );
    const base = selected.slice(0, maxBaseLength).trimEnd();
    const candidate = `${base}${suffixText}`;
    const key = candidate.toLowerCase();
    if (!usedNames.has(key)) {
      usedNames.add(key);
      return candidate;
    }
    suffix += 1;
  }
  const generated = `${selected}-${Date.now()}`;
  usedNames.add(generated.toLowerCase());
  return generated;
};

export const getFallbackFunnyCatNames = (): string[] => [
  ...FALLBACK_FUNNY_CAT_NAMES,
];
