import { useSyncExternalStore } from "react";
import published from "virtual:topo-published";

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
    simplify: number;
    minLoop: number;

    // Style
    strokeWidth: number;
    indexWidth: number;
    opacity: number;
    debug: number;

    // Effect: temporarily redraws the terrain as ASCII or dither art (see fx/)
    fxLook: number; // 0 off, 1 ascii, 2 dither
    fxTrigger: number; // 0 manual, 1 once after load, 2 repeat, 3 hover, 4 repeat with hover flipping it
    fxDelay: number;
    fxSweep: number;
    fxStay: number;
    fxRest: number;
    fxRestMatch: number; // 1: time as normal = time as the effect
    fxEdge: number;
    fxShimmer: number;
    fxFlicker: number;
    fxRadius: number;
    fxOpacity: number; // × the page's topo opacity, like `opacity`
    fxOpacityLink: number; // 1: the effect uses `opacity`
    fxAsciiSize: number;
    fxAsciiDensity: number;
    fxAsciiSet: number;
    fxAsciiLines: number;
    fxDitherSize: number;
    fxDitherPattern: number;
    fxDitherTone: number;
    fxDitherContrast: number;
    fxDitherBrightness: number;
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
    simplify: 0.5,
    minLoop: 40,

    strokeWidth: 0.7,
    indexWidth: 1.25,
    opacity: 1,
    debug: 0,

    fxLook: 1,
    fxTrigger: 1,
    fxDelay: 1.2,
    fxSweep: 8,
    fxStay: 8,
    fxRest: 8,
    fxRestMatch: 1,
    fxEdge: 320,
    fxShimmer: 0.4,
    fxFlicker: 5,
    fxRadius: 180,
    fxOpacity: 1,
    fxOpacityLink: 1,
    fxAsciiSize: 11,
    fxAsciiDensity: 0.45,
    fxAsciiSet: 0,
    fxAsciiLines: 1,
    fxDitherSize: 3,
    fxDitherPattern: 1,
    fxDitherTone: 1,
    fxDitherContrast: 1.3,
    fxDitherBrightness: 0,
};

export type ParamKey = keyof TopoParams;

/** Settings of the ASCII/dither effect; none of them change the terrain. */
export const FX_KEYS = (Object.keys(DEFAULT_PARAMS) as ParamKey[]).filter((k) => k.startsWith("fx"));

/** Parameters that only change how the terrain is drawn, not where it is. */
export const STYLE_KEYS = new Set<ParamKey>(["strokeWidth", "indexWidth", "opacity", "debug", ...FX_KEYS]);

/** The tuner exists only in development builds; production serves the published preset. */
export const TUNER_ENABLED = import.meta.env.DEV;

/** Defaults with the published preset (saved from the tuner into src/topo/saved.json) applied. */
export const BASE_PARAMS: TopoParams = { ...DEFAULT_PARAMS, ...pick(published) };

function pick(v: unknown): Partial<TopoParams> {
    if (!v || typeof v !== "object") return {};
    return Object.fromEntries(Object.entries(v).filter(([k, x]) => k in DEFAULT_PARAMS && typeof x === "number")) as Partial<TopoParams>;
}

const STORAGE_KEY = "topo-params";

/** Dev: last session's tuning, with ?topo={"connect":1} overriding values for this visit. */
function load(): TopoParams {
    if (!TUNER_ENABLED) return { ...BASE_PARAMS, debug: 0 };
    let saved: unknown = null, url: unknown = null;
    try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        const raw = new URLSearchParams(location.search).get("topo");
        if (raw) url = JSON.parse(raw);
    } catch {
        /* ignore */
    }
    return { ...BASE_PARAMS, ...pick(saved), ...pick(url) };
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
    /** Replace everything (keeps debug as is). */
    replace(next: TopoParams) {
        topoStore.set({ ...next, debug: state.debug });
    },
    subscribe(l: () => void) {
        listeners.add(l);
        return () => listeners.delete(l);
    },
};

export const useTopoParams = () => useSyncExternalStore(topoStore.subscribe, topoStore.get, topoStore.get);
