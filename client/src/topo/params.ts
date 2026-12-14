import { useSyncExternalStore } from "react";

/**
 * Every knob of the procedural topography. Distances are in CSS px unless noted;
 * noise frequencies are cycles per 100px so features keep a real-world scale
 * regardless of island size.
 */
export type TopoParams = {
    seed: number;

    // Layout: where islands go and how many fit
    maxIslands: number;
    sizeMin: number;
    sizeMax: number;
    aspect: number;
    gapSameNarrow: number;
    gapSameWide: number;
    gapAnyNarrow: number;
    gapAnyWide: number;
    narrowAt: number;
    wideAt: number;
    islandGap: number;
    band: number;
    bleed: number;
    contentPad: number;

    // Shape: the island's silhouette
    lobesMin: number;
    lobesMax: number;
    lobeSpread: number;
    lobeSize: number;
    falloff: number;
    coastWarp: number;
    coastFreq: number;
    edgeFade: number;

    // Terrain: the heightfield inside the island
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
};

export const DEFAULT_PARAMS: TopoParams = {
    seed: 7,

    maxIslands: 40,
    sizeMin: 160,
    sizeMax: 440,
    aspect: 1.6,
    gapSameNarrow: 640,
    gapSameWide: 300,
    gapAnyNarrow: 300,
    gapAnyWide: 120,
    narrowAt: 1100,
    wideAt: 1800,
    islandGap: 60,
    band: 0.3,
    bleed: 0.5,
    contentPad: 32,

    lobesMin: 1,
    lobesMax: 3,
    lobeSpread: 0.34,
    lobeSize: 0.19,
    falloff: 1,
    coastWarp: 0.1,
    coastFreq: 0.55,
    edgeFade: 0.2,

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
};

export type ParamKey = keyof TopoParams;
export type ParamSpec = { key: ParamKey; label: string; min: number; max: number; step: number; hint?: string };

/** Slider definitions for the tuner, grouped. */
export const PARAM_GROUPS: { name: string; params: ParamSpec[] }[] = [
    {
        name: "Layout",
        params: [
            { key: "seed", label: "Seed", min: 0, max: 9999, step: 1 },
            { key: "maxIslands", label: "Max islands", min: 0, max: 80, step: 1 },
            { key: "sizeMin", label: "Size min", min: 60, max: 600, step: 10 },
            { key: "sizeMax", label: "Size max", min: 60, max: 800, step: 10 },
            { key: "aspect", label: "Aspect spread", min: 1, max: 3, step: 0.05, hint: "max width/height ratio" },
            { key: "gapSameNarrow", label: "Same-side gap (narrow)", min: 0, max: 1200, step: 10 },
            { key: "gapSameWide", label: "Same-side gap (wide)", min: 0, max: 1200, step: 10 },
            { key: "gapAnyNarrow", label: "Any-side gap (narrow)", min: 0, max: 800, step: 10 },
            { key: "gapAnyWide", label: "Any-side gap (wide)", min: 0, max: 800, step: 10 },
            { key: "narrowAt", label: "Narrow width", min: 320, max: 2400, step: 10 },
            { key: "wideAt", label: "Wide width", min: 320, max: 3200, step: 10 },
            { key: "islandGap", label: "Island clearance", min: 0, max: 200, step: 5 },
            { key: "band", label: "Margin band", min: 0.1, max: 0.5, step: 0.01, hint: "fraction of width per side" },
            { key: "bleed", label: "Edge bleed", min: 0, max: 0.9, step: 0.05, hint: "how far off-screen" },
            { key: "contentPad", label: "Content padding", min: 0, max: 120, step: 2 },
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
            { key: "edgeFade", label: "Box edge fade", min: 0, max: 0.4, step: 0.01 },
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
            { key: "elevationMin", label: "Min elevation", min: 0.1, max: 1, step: 0.01 },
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
            { key: "opacity", label: "Opacity ×", min: 0, max: 2, step: 0.05 },
        ],
    },
];

/** Parameters that only affect placement; everything else forces islands to regenerate. */
export const LAYOUT_KEYS = new Set<ParamKey>(PARAM_GROUPS[0].params.map((p) => p.key).filter((k) => k !== "seed"));
const STYLE_KEYS = new Set<ParamKey>(["strokeWidth", "indexWidth", "opacity"]);

/** A string that changes only when the generated terrain would. */
export const terrainKey = (p: TopoParams) =>
    (Object.keys(p) as ParamKey[])
        .filter((k) => !LAYOUT_KEYS.has(k) && !STYLE_KEYS.has(k))
        .map((k) => p[k])
        .join(",");

/** The tuner shows in dev, or on any build with ?topo in the URL. */
export const TUNER_ENABLED =
    import.meta.env.DEV || (typeof location !== "undefined" && new URLSearchParams(location.search).has("topo"));

const STORAGE_KEY = "topo-params";

function load(): TopoParams {
    if (!TUNER_ENABLED) return DEFAULT_PARAMS;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return { ...DEFAULT_PARAMS, ...JSON.parse(raw) };
    } catch {
        /* ignore */
    }
    return DEFAULT_PARAMS;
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
