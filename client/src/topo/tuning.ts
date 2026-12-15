import { DEFAULT_PARAMS, FX_KEYS, type ParamKey, type TopoParams } from "./params";
import { ASCII_SETS, DITHER_PATTERNS, DITHER_TONES } from "./fx/looks";

/* Dev-only: everything the tuner needs. Nothing here is imported by the production build. */

export type ParamSpec = {
    key: ParamKey;
    label: string;
    min: number;
    max: number;
    step: number;
    hint?: string;
    /** Render as a set of choices instead of a slider; values are 0..n-1. */
    options?: string[];
};

/** Control definitions for the tuner, grouped. */
export const PARAM_GROUPS: { name: string; params: ParamSpec[] }[] = [
    {
        name: "Placement",
        params: [
            { key: "seed", label: "Seed", min: 0, max: 9999, step: 1 },
            {
                key: "placement", label: "Mode", min: 0, max: 2, step: 1, options: ["Auto", "Margins", "Whitespace"],
                hint: "Margins: side gutters, may bleed off-screen. Whitespace: any open space, fully on screen. Auto: whitespace below the width threshold.",
            },
            { key: "autoBelow", label: "Auto: whitespace below", min: 320, max: 2400, step: 10, hint: "viewport width (px)" },
            { key: "maxIslands", label: "Max islands", min: 0, max: 80, step: 1 },
            { key: "sizeMin", label: "Size min", min: 60, max: 600, step: 10 },
            { key: "sizeMax", label: "Size max", min: 60, max: 800, step: 10 },
            { key: "aspect", label: "Aspect spread", min: 1, max: 3, step: 0.05, hint: "max width/height ratio by choice" },
            { key: "islandGap", label: "Margins: island spacing", min: 0, max: 400, step: 5 },
            { key: "minSize", label: "Whitespace: min size", min: 30, max: 300, step: 5, hint: "smallest island worth drawing" },
            { key: "maxAspect", label: "Whitespace: max stretch", min: 1, max: 6, step: 0.1, hint: "how long an island may get to fill a strip" },
            { key: "perScreen", label: "Whitespace: per screen", min: 0.5, max: 10, step: 0.5, hint: "max islands within one viewport height; biggest spaces win" },
            { key: "spacing", label: "Whitespace: spacing", min: 0, max: 600, step: 10, hint: "min gap between islands (px)" },
            { key: "edgeMargin", label: "Whitespace: screen margin", min: -100, max: 80, step: 2, hint: "negative lets islands bleed off-screen" },
            { key: "gapSameNarrow", label: "Margins: same-side gap (narrow)", min: 0, max: 1200, step: 10 },
            { key: "gapSameWide", label: "Margins: same-side gap (wide)", min: 0, max: 1200, step: 10 },
            { key: "gapAnyNarrow", label: "Margins: any-side gap (narrow)", min: 0, max: 800, step: 10 },
            { key: "gapAnyWide", label: "Margins: any-side gap (wide)", min: 0, max: 800, step: 10 },
            { key: "narrowAt", label: "Margins: narrow width", min: 320, max: 2400, step: 10 },
            { key: "wideAt", label: "Margins: wide width", min: 320, max: 3200, step: 10 },
            { key: "band", label: "Margins: band", min: 0.1, max: 0.5, step: 0.01, hint: "fraction of width per side" },
            { key: "bleed", label: "Margins: edge bleed", min: 0, max: 0.9, step: 0.05, hint: "how far off-screen" },
        ],
    },
    {
        name: "Text clearance",
        params: [
            { key: "textClear", label: "Clearance", min: 0, max: 120, step: 1, hint: "no lines this close to text (px)" },
            { key: "textFade", label: "Fade", min: 0, max: 120, step: 1, hint: "terrain ramps up over this distance" },
            { key: "textJitter", label: "Edge jitter", min: 0, max: 40, step: 1, hint: "organic wobble on the clearance edge" },
            { key: "textMerge", label: "Merge gaps", min: 0, max: 120, step: 2, hint: "treat gaps narrower than ~2Ã— this between text as part of the block" },
            { key: "avoidRules", label: "Avoid divider lines", min: 0, max: 1, step: 1, options: ["No", "Yes"] },
        ],
    },
    {
        name: "Connection",
        params: [
            { key: "connect", label: "Connectedness", min: 0, max: 1, step: 0.01, hint: "0 isolated islands â†’ 1 land everywhere" },
            { key: "continentFreq", label: "Continent frequency", min: 0.02, max: 1.5, step: 0.01 },
            { key: "continentHeight", label: "Continent height", min: 0.05, max: 1, step: 0.01, hint: "plains vs. island peaks" },
            { key: "reach", label: "Reach", min: 0, max: 4, step: 0.05, hint: "keep connecting land within this many island-sizes of an island (0 = anywhere); relaxes as connectedness nears 1" },
            { key: "continentSoft", label: "Continent softness", min: 0.01, max: 0.5, step: 0.01 },
        ],
    },
    {
        name: "Shape",
        params: [
            { key: "lobesMin", label: "Lobes min", min: 1, max: 6, step: 1 },
            { key: "lobesMax", label: "Lobes max", min: 1, max: 8, step: 1 },
            { key: "lobeSpread", label: "Lobe spread", min: 0, max: 0.6, step: 0.01 },
            { key: "lobeSize", label: "Lobe size", min: 0.08, max: 0.4, step: 0.005 },
            { key: "falloff", label: "Falloff power", min: 0.3, max: 3, step: 0.05 },
            { key: "coastWarp", label: "Coast warp", min: 0, max: 0.3, step: 0.005 },
            { key: "coastFreq", label: "Coast frequency", min: 0.1, max: 4, step: 0.05 },
        ],
    },
    {
        name: "Terrain",
        params: [
            { key: "frequency", label: "Frequency", min: 0.1, max: 4, step: 0.05 },
            { key: "octaves", label: "Octaves", min: 1, max: 8, step: 1 },
            { key: "lacunarity", label: "Lacunarity", min: 1.2, max: 3.5, step: 0.05 },
            { key: "gain", label: "Gain", min: 0.1, max: 0.9, step: 0.01 },
            { key: "ridge", label: "Ridged mix", min: 0, max: 1, step: 0.01 },
            { key: "warp", label: "Domain warp", min: 0, max: 3, step: 0.05 },
            { key: "warpFreq", label: "Warp frequency", min: 0.05, max: 3, step: 0.05 },
            { key: "relief", label: "Relief", min: 0, max: 1, step: 0.01, hint: "terrain vs. smooth dome" },
            { key: "sharpness", label: "Sharpness", min: 0.4, max: 3, step: 0.05 },
            { key: "elevationMin", label: "Min island elevation", min: 0.1, max: 1, step: 0.01 },
        ],
    },
    {
        name: "Contours",
        params: [
            { key: "seaLevel", label: "Sea level", min: 0.01, max: 0.5, step: 0.005 },
            { key: "interval", label: "Interval", min: 0.02, max: 0.3, step: 0.002 },
            { key: "indexEvery", label: "Index every", min: 1, max: 10, step: 1 },
            { key: "cell", label: "Grid cell (px)", min: 2, max: 12, step: 0.5, hint: "lower = finer, slower" },
            { key: "smoothing", label: "Smoothing", min: 0, max: 4, step: 1, hint: "0 straight segments; 1+ smooth curves, each step irons out more jitter" },
            { key: "simplify", label: "Simplify (px)", min: 0, max: 3, step: 0.05, hint: "drop points that bend the line less than this; smaller files, faster drawing" },
            { key: "minLoop", label: "Min loop length", min: 0, max: 200, step: 2 },
        ],
    },
    {
        name: "Style",
        params: [
            { key: "strokeWidth", label: "Stroke", min: 0.2, max: 3, step: 0.05 },
            { key: "indexWidth", label: "Index stroke", min: 0.2, max: 4, step: 0.05 },
            { key: "opacity", label: "Opacity Ã—", min: 0, max: 2, step: 0.05 },
            { key: "debug", label: "Show obstacles", min: 0, max: 1, step: 1, options: ["Off", "On"] },
        ],
    },
    {
        name: "Effect",
        params: [
            { key: "fxLook", label: "Effect", min: 0, max: 2, step: 1, options: ["Off", "ASCII", "Dither"], hint: "temporarily redraws the terrain as ASCII or dither art" },
            {
                key: "fxTrigger", label: "When", min: 0, max: 4, step: 1, options: ["Play only", "Once", "Repeat", "Hover", "Repeat + hover"],
                hint: "Play only: just the Play button. Once: a wave after load. Repeat: a wave every few seconds. Hover: follows the pointer. Repeat + hover: repeating waves, and the pointer flips whatever is under it.",
            },
            { key: "fxDelay", label: "Wave: delay after load (s)", min: 0, max: 10, step: 0.1 },
            { key: "fxSweep", label: "Wave: sweep time (s)", min: 0.5, max: 40, step: 0.5, hint: "time for each sweep (in, and back out) to travel one screen height down the page; longer is calmer" },
            { key: "fxStay", label: "Wave: time as effect (s)", min: 0, max: 120, step: 0.5, hint: "how long each point stays transformed; shorter than the sweep time makes a passing band" },
            { key: "fxRestMatch", label: "Wave: time as normal", min: 0, max: 1, step: 1, options: ["Custom", "Same as effect"], hint: "when repeating" },
            { key: "fxRest", label: "Wave: time as normal (s)", min: 0, max: 300, step: 1, hint: "how long each point stays normal between repeats" },
            { key: "fxEdge", label: "Wave: edge softness (px)", min: 20, max: 1500, step: 10, hint: "height of the gradual transition at each sweep's front; wider is gentler" },
            { key: "fxShimmer", label: "Shimmer", min: 0, max: 1, step: 0.05, hint: "flicker and scrambling in the transition; 0 is a steady dissolve" },
            { key: "fxFlicker", label: "Flicker speed (/s)", min: 0, max: 20, step: 1, hint: "how often the shimmer changes; 0 holds still, lower is calmer" },
            { key: "fxRadius", label: "Hover: radius (px)", min: 40, max: 600, step: 10 },
            { key: "fxOpacityLink", label: "Opacity", min: 0, max: 1, step: 1, options: ["Separate", "Linked"], hint: "Linked: the effect and the lines share one opacity, and either slider moves both" },
            { key: "fxOpacity", label: "Effect: opacity ×", min: 0, max: 2, step: 0.05, hint: "how visible the ASCII or dither is" },
            { key: "fxAsciiSize", label: "ASCII: size (px)", min: 5, max: 32, step: 1 },
            { key: "fxAsciiDensity", label: "ASCII: density", min: 0, max: 1, step: 0.05, hint: "0 contour lines only, 1 every bit of land shaded" },
            { key: "fxAsciiSet", label: "ASCII: characters", min: 0, max: ASCII_SETS.length - 1, step: 1, options: ASCII_SETS.map((s) => s.name) },
            { key: "fxAsciiLines", label: "ASCII: contour lines", min: 0, max: 1, step: 1, options: ["Off", "On"] },
            { key: "fxDitherSize", label: "Dither: pixel size (px)", min: 1, max: 12, step: 1 },
            { key: "fxDitherPattern", label: "Dither: pattern", min: 0, max: DITHER_PATTERNS.length - 1, step: 1, options: DITHER_PATTERNS },
            { key: "fxDitherTone", label: "Dither: tone", min: 0, max: DITHER_TONES.length - 1, step: 1, options: DITHER_TONES, hint: "Height: higher is denser. Relief: lit from the upper left. Terraces: steps between contour lines." },
            { key: "fxDitherContrast", label: "Dither: contrast", min: 0.2, max: 4, step: 0.05 },
            { key: "fxDitherBrightness", label: "Dither: brightness", min: -0.6, max: 0.6, step: 0.02 },
        ],
    },
];

/** Effect controls that matter for the current effect and trigger. */
export function fxSpecsFor(P: TopoParams): ParamSpec[] {
    const effect = PARAM_GROUPS.find((g) => g.name === "Effect")!.params;
    if (P.fxLook <= 0) return effect.slice(0, 1);
    // The lines' own opacity sits with the effect's, so the two can be balanced in one place.
    const lines = { ...PARAM_GROUPS.find((g) => g.name === "Style")!.params.find((s) => s.key === "opacity")!, label: "Lines: opacity ×" };
    const at = effect.findIndex((s) => s.key === "fxOpacityLink");
    const all = [...effect.slice(0, at), lines, ...effect.slice(at)];
    const hover = P.fxTrigger === 3, repeat = P.fxTrigger === 2 || P.fxTrigger === 4;
    return all.filter((s) => {
        const k = s.key;
        if (k === "fxDelay") return P.fxTrigger === 1 || repeat;
        if (k === "fxRestMatch") return repeat;
        if (k === "fxRest") return repeat && P.fxRestMatch <= 0;
        if (k.startsWith("fxAscii")) return P.fxLook === 1;
        if (k.startsWith("fxDither")) return P.fxLook === 2;
        if (k === "fxRadius") return hover || P.fxTrigger === 4;
        if (k === "fxSweep" || k === "fxStay" || k === "fxEdge") return !hover;
        return true;
    });
}

/** The change a control makes, keeping linked settings together. */
export function controlPatch(P: TopoParams, key: ParamKey, v: number): Partial<TopoParams> {
    const linked = P.fxOpacityLink > 0;
    if (linked && (key === "opacity" || key === "fxOpacity")) return { opacity: v, fxOpacity: v };
    if (key === "fxOpacityLink" && v > 0) return { fxOpacityLink: v, fxOpacity: P.opacity }; // linking adopts the lines' value
    return { [key]: v };
}

/** The value a control shows: a linked effect opacity is the lines' opacity (presets may move only that). */
export const controlValue = (P: TopoParams, key: ParamKey) => (key === "fxOpacity" && P.fxOpacityLink > 0 ? P.opacity : P[key]);

/* ---------- simple controls ---------- */

const SPECS = new Map<ParamKey, ParamSpec>(PARAM_GROUPS.flatMap((g) => g.params.map((p) => [p.key, p] as const)));

/** Snap to the parameter's slider step and range. */
export function snap(key: ParamKey, v: number): number {
    const s = SPECS.get(key);
    if (!s) return v;
    const r = Math.round((v - s.min) / s.step) * s.step + s.min;
    return Math.min(s.max, Math.max(s.min, Number(r.toFixed(4))));
}

/**
 * One slider that moves a coherent group of parameters along a curve:
 * [value at 0, value at 0.5, value at 1]. The middle is always the default, so every
 * slider at 0.5 reproduces the default look. `primary` is the parameter the slider's
 * position is read back from, so it stays truthful after fine-tuning in Advanced.
 */
export type Macro = {
    key: string;
    label: string;
    lo: string;
    hi: string;
    primary: ParamKey;
    map: Partial<Record<ParamKey, [number, number]>>; // [at 0, at 1]; default sits at 0.5
};

export const MACROS: Macro[] = [
    {
        key: "amount", label: "Amount", lo: "sparse", hi: "plentiful", primary: "perScreen",
        map: {
            perScreen: [0.5, 6], maxIslands: [10, 80], spacing: [320, 30], minSize: [150, 50], islandGap: [180, 20],
            gapSameNarrow: [1000, 260], gapSameWide: [700, 120], gapAnyNarrow: [600, 100], gapAnyWide: [400, 40],
        },
    },
    {
        key: "size", label: "Island size", lo: "small", hi: "large", primary: "sizeMax",
        map: { sizeMax: [240, 700], sizeMin: [90, 280], maxAspect: [2.2, 4.2], lobeSpread: [0.24, 0.42] },
    },
    {
        key: "connect", label: "Connection", lo: "isolated", hi: "one landscape", primary: "connect",
        map: { connect: [0, 1], reach: [0.8, 2.4], continentHeight: [0.35, 0.6] },
    },
    {
        key: "rugged", label: "Ruggedness", lo: "smooth", hi: "rugged", primary: "ridge",
        map: {
            ridge: [0.2, 0.95], warp: [0.25, 1.8], coastWarp: [0.03, 0.18], coastFreq: [0.4, 0.95], octaves: [3, 7],
            gain: [0.36, 0.55], frequency: [0.4, 0.85], lobesMax: [1, 5], sharpness: [1, 1.45], textJitter: [5, 20],
            smoothing: [3, 1],
        },
    },
    {
        key: "detail", label: "Contour detail", lo: "few lines", hi: "many lines", primary: "interval",
        map: { interval: [0.13, 0.04], indexEvery: [3, 5], minLoop: [80, 18], simplify: [1, 0.3], cell: [5, 3] },
    },
    {
        key: "room", label: "Breathing room", lo: "close to text", hi: "airy", primary: "textClear",
        map: { textClear: [10, 54], textFade: [10, 44], textMerge: [24, 72], edgeMargin: [0, 24] },
    },
    {
        key: "ink", label: "Ink", lo: "faint", hi: "bold", primary: "strokeWidth",
        map: { strokeWidth: [0.4, 1.15], indexWidth: [0.75, 2], opacity: [0.55, 1.6] },
    },
];

const curve = (key: ParamKey, [a, b]: [number, number], t: number) => {
    const mid = DEFAULT_PARAMS[key];
    return t <= 0.5 ? a + (mid - a) * (t / 0.5) : mid + (b - mid) * ((t - 0.5) / 0.5);
};

/** The parameter changes for setting a simple control to t ∈ [0, 1]. */
export function applyMacro(m: Macro, t: number): Partial<TopoParams> {
    const out: Partial<TopoParams> = {};
    for (const [k, range] of Object.entries(m.map) as [ParamKey, [number, number]][]) out[k] = snap(k, curve(k, range, t));
    return out;
}

/** Where a simple control currently sits, read back from its primary parameter. */
export function macroValue(m: Macro, P: TopoParams): number {
    const [a, b] = m.map[m.primary]!;
    const mid = DEFAULT_PARAMS[m.primary], v = P[m.primary];
    const seg = (from: number, to: number) => (to === from ? 0 : (v - from) / (to - from));
    const lower = seg(a, mid);
    if (lower >= 0 && lower <= 1) return lower / 2;
    return 0.5 + Math.min(1, Math.max(0, seg(mid, b))) / 2;
}

/**
 * Starting points, calmest to busiest: each is a position for every simple control
 * (unlisted ones sit at 0.5). The middle group keeps islands few and well clear of text
 * and varies their character instead of their number.
 */
export const LOOKS: { name: string; hint: string; macros: Record<string, number> }[] = [
    { name: "Quiet", hint: "a few small, smooth, separate islands", macros: { amount: 0.25, size: 0.35, connect: 0.1, rugged: 0.35, detail: 0.35, room: 0.65, ink: 0.4 } },
    { name: "Still", hint: "few islands, gently joined, lots of room around text", macros: { amount: 0.2, size: 0.45, connect: 0.35, rugged: 0.5, detail: 0.45, room: 0.82, ink: 0.42 } },
    { name: "Drift", hint: "like Still with a little more presence", macros: { amount: 0.3, size: 0.5, connect: 0.42, rugged: 0.58, detail: 0.48, room: 0.78, ink: 0.46 } },
    { name: "Coastline", hint: "few, larger islands with shelves and inlets", macros: { amount: 0.25, size: 0.62, connect: 0.55, rugged: 0.55, detail: 0.5, room: 0.8, ink: 0.48 } },
    { name: "Crags", hint: "few islands, sharp and rugged", macros: { amount: 0.2, size: 0.52, connect: 0.45, rugged: 0.88, detail: 0.5, room: 0.86, ink: 0.52 } },
    { name: "Scattered", hint: "more, smaller islands that still keep their distance", macros: { amount: 0.42, size: 0.38, connect: 0.4, rugged: 0.55, detail: 0.45, room: 0.72, ink: 0.44 } },
    { name: "Default", hint: "the balanced starting point", macros: {} },
    { name: "Light archipelago", hint: "Archipelago, toned down", macros: { amount: 0.58, size: 0.4, connect: 0.52, rugged: 0.55, detail: 0.48, room: 0.65, ink: 0.45 } },
    { name: "Archipelago", hint: "many islands with shared shelves", macros: { amount: 0.75, size: 0.4, connect: 0.6, rugged: 0.6 } },
    { name: "Highlands", hint: "fewer, larger, rugged masses", macros: { amount: 0.35, size: 0.8, connect: 0.55, rugged: 0.85, detail: 0.65 } },
    { name: "Full map", hint: "terrain everywhere except around text", macros: { connect: 1, rugged: 0.6, detail: 0.55, room: 0.45, ink: 0.35 } },
];

/** The full parameter set for a look, keeping the current seed and placement mode. */
export function lookParams(look: (typeof LOOKS)[number], keep: TopoParams): TopoParams {
    let next: TopoParams = { ...DEFAULT_PARAMS, seed: keep.seed, placement: keep.placement, debug: keep.debug };
    for (const k of FX_KEYS) next[k] = keep[k]; // looks shape the terrain, not the effect
    for (const m of MACROS) next = { ...next, ...applyMacro(m, look.macros[m.key] ?? 0.5) };
    return next;
}

/** Random positions for every simple control (kept away from the extremes) and a fresh seed. */
export function surpriseParams(keep: TopoParams): TopoParams {
    let next: TopoParams = { ...keep, seed: Math.floor(Math.random() * 10000) };
    for (const m of MACROS) next = { ...next, ...applyMacro(m, 0.12 + Math.random() * 0.76) };
    return next;
}

/* ---------- saved presets (dev server endpoint, see vite.config.ts) ---------- */

export type SavedPreset = { name: string; params: TopoParams; savedAt: string };
export type SavedFile = { published: string | null; presets: SavedPreset[] };

export async function fetchSaved(): Promise<SavedFile> {
    const res = await fetch("/__topo/saved");
    if (!res.ok) throw new Error(`load failed (${res.status})`);
    return res.json();
}

export async function writeSaved(f: SavedFile): Promise<void> {
    const res = await fetch("/__topo/saved", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
    if (!res.ok) throw new Error(await res.text());
}
