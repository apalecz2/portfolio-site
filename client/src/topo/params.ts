import { useSyncExternalStore } from "react";

/**
 * Every knob of the procedural topography. Distances are in CSS px unless noted;
 * noise frequencies are cycles per 100px so features keep a real-world scale
 * regardless of island size.
 */
export type TopoParams = {
    seed: number;

    // Placement: where islands go and how many fit
    placement: number; // 0 auto, 1 margins, 2 whitespace
    autoBelow: number;
    maxIslands: number;
    sizeMin: number;
    sizeMax: number;
    aspect: number;
    islandGap: number;
    // whitespace mode
    minSize: number;
    maxAspect: number;
    edgeMargin: number;
    perScreen: number;
    spacing: number;
    // margins mode
    gapSameNarrow: number;
    gapSameWide: number;
    gapAnyNarrow: number;
    gapAnyWide: number;
    narrowAt: number;
    wideAt: number;
    band: number;
    bleed: number;

    // Text: how terrain keeps clear of content
    textClear: number;
    textFade: number;
    textJitter: number;
    textMerge: number;
    avoidRules: number;

    // Connection: land between islands
    connect: number;
    continentFreq: number;
    continentHeight: number;
    continentSoft: number;
    reach: number;

    // Shape: each island's silhouette
    lobesMin: number;
    lobesMax: number;
    lobeSpread: number;
    lobeSize: number;
    falloff: number;
    coastWarp: number;
    coastFreq: number;

    // Terrain: the heightfield
    frequency: number;
    octaves: number;
    lacunarity: number;
    gain: number;
    ridge: number;
    warp: number;
    warpFreq: number;
    relief: number;
    sharpness: number;
    elevationMin: number;

    // Contours
    seaLevel: number;
    interval: number;
    indexEvery: number;
    cell: number;
    smoothing: number;
    minLoop: number;

    // Style
    strokeWidth: number;
    indexWidth: number;
    opacity: number;
    debug: number;
};

export const DEFAULT_PARAMS: TopoParams = {
    seed: 7,

    placement: 0,
    autoBelow: 1100,
    maxIslands: 40,
    sizeMin: 160,
    sizeMax: 440,
    aspect: 1.6,
    islandGap: 60,
    minSize: 90,
    maxAspect: 3.2,
    edgeMargin: 6,
    perScreen: 2,
    spacing: 140,
    gapSameNarrow: 640,
    gapSameWide: 300,
    gapAnyNarrow: 300,
    gapAnyWide: 120,
    narrowAt: 1100,
    wideAt: 1800,
    band: 0.3,
    bleed: 0.5,

    textClear: 26,
    textFade: 22,
    textJitter: 12,
    textMerge: 40,
    avoidRules: 0,

    connect: 0.4,
    continentFreq: 0.22,
    continentHeight: 0.45,
    continentSoft: 0.12,
    reach: 1.2,

    lobesMin: 1,
    lobesMax: 3,
    lobeSpread: 0.34,
    lobeSize: 0.19,
    falloff: 1,
    coastWarp: 0.1,
    coastFreq: 0.55,

    frequency: 0.55,
    octaves: 5,
    lacunarity: 2.1,
    gain: 0.45,
    ridge: 0.75,
    warp: 0.9,
    warpFreq: 0.35,
    relief: 0.6,
    sharpness: 1.15,
    elevationMin: 0.6,

    seaLevel: 0.08,
    interval: 0.07,
    indexEvery: 4,
    cell: 4,
    smoothing: 2,
    minLoop: 40,

    strokeWidth: 0.7,
    indexWidth: 1.25,
    opacity: 1,
    debug: 0,
};

export type ParamKey = keyof TopoParams;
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
            { key: "smoothing", label: "Smoothing passes", min: 0, max: 4, step: 1 },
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
];

/** Parameters that only change how lines are drawn, not where they are. */
export const STYLE_KEYS = new Set<ParamKey>(["strokeWidth", "indexWidth", "opacity", "debug"]);

/** The tuner shows in dev, or on any build with ?topo in the URL. */
const query = typeof location !== "undefined" ? new URLSearchParams(location.search) : null;
export const TUNER_ENABLED = import.meta.env.DEV || !!query?.has("topo");

const STORAGE_KEY = "topo-params";

/** ?topo={"connect":1} overrides values for this visit (handy for sharing a configuration). */
function fromUrl(): Partial<TopoParams> {
    const raw = query?.get("topo");
    if (!raw) return {};
    try {
        const v = JSON.parse(raw);
        return v && typeof v === "object" ? v : {};
    } catch {
        return {};
    }
}

function load(): TopoParams {
    if (!TUNER_ENABLED) return DEFAULT_PARAMS;
    let saved: Partial<TopoParams> = {};
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) saved = JSON.parse(raw);
    } catch {
        /* ignore */
    }
    // Drop keys from older versions so they don't linger in storage.
    const known = Object.fromEntries(Object.entries({ ...saved, ...fromUrl() }).filter(([k]) => k in DEFAULT_PARAMS));
    return { ...DEFAULT_PARAMS, ...known };
}

let state = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const topoStore = {
    get: () => state,
    set(patch: Partial<TopoParams>) {
        state = { ...state, ...patch };
        if (TUNER_ENABLED) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        emit();
    },
    reset() {
        state = DEFAULT_PARAMS;
        if (TUNER_ENABLED) localStorage.removeItem(STORAGE_KEY);
        emit();
    },
    subscribe(l: () => void) {
        listeners.add(l);
        return () => listeners.delete(l);
    },
};

export const useTopoParams = () => useSyncExternalStore(topoStore.subscribe, topoStore.get, topoStore.get);
