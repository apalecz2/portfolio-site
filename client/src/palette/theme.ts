import { useSyncExternalStore } from "react";
import { cmykToRgb, contrast, oklchToRgb, rgbToOklch, toHex, toRgba, type Lch, type Rgb } from "./color";
import { COLORS, COMBINATIONS } from "./wada";

/** sRGB value of each book colour, by colour id. */
export const COLOR_RGB: readonly Rgb[] = COLORS.map((c) => cmykToRgb(c.cmyk));
export const colorHex = (id: number) => toHex(COLOR_RGB[id - 1]);

const TOKENS = ["paper", "ink", "sub", "rule", "on-accent", "accent", "accent-2", "accent-3"] as const;
type Theme = Record<(typeof TOKENS)[number], string>;

/** Change lightness in steps until `fg` reaches `target` contrast against `bg` (or hits the end of the range). */
function fit(fg: Lch, bg: Rgb, target: number, dir: 1 | -1): Rgb {
    let lch = fg;
    let rgb = oklchToRgb(lch);
    while (contrast(rgb, bg) < target && (dir < 0 ? lch.l > 0 : lch.l < 1)) {
        lch = { ...lch, l: lch.l + dir * 0.01 };
        rgb = oklchToRgb(lch);
    }
    return rgb;
}

const mix = (a: Lch, b: Lch, t: number): Lch => ({ l: a.l + (b.l - a.l) * t, c: a.c + (b.c - a.c) * t, h: a.h });

/**
 * Where the background colour comes from.
 * - `auto`: a pale colour in the combination becomes the paper (dark mode: the darkest colour tints it).
 * - `plain`: neutral off-white / near-black; every colour in the combination is used as an accent.
 * - a number: that position in the combination tints the background in both modes.
 * `strength` (0–1) blends from neutral (0) to the full colour (1). It has no effect with `plain`.
 */
export type Backdrop = { source: "auto" | "plain" | number; strength: number };
export const DEFAULT_BACKDROP: Backdrop = { source: "auto", strength: 1 };

const NEUTRAL_LIGHT: Lch = { l: 0.975, c: 0, h: 0 };
const NEUTRAL_DARK: Lch = { l: 0.16, c: 0, h: 0 };
const clamp = (x: number, lo: number, hi: number) => Math.min(Math.max(x, lo), hi);
/** Blend from a neutral towards `to`, keeping `to`'s hue. */
const toward = (neutral: Lch, to: Lch, t: number): Lch => ({ l: neutral.l + (to.l - neutral.l) * t, c: to.c * t, h: to.h });

/**
 * Turn a combination into the site's light (paper) and dark (darkroom) tokens.
 * Accents keep each colour's hue and chroma and only move in lightness until they read as text (4.5:1).
 * Ink borrows the hue of the darkest / lightest colour; the background follows `backdrop`.
 */
export function deriveThemes(ids: readonly number[], backdrop: Backdrop = DEFAULT_BACKDROP): { light: Theme; dark: Theme } {
    const cols = ids.map((id) => ({ id, lch: rgbToOklch(COLOR_RGB[id - 1]) }));
    const byLight = [...cols].sort((a, b) => b.lch.l - a.lch.l);
    const lightest = byLight[0].lch;
    const darkest = byLight[byLight.length - 1].lch;
    // Grey, black and white make weak accents; put the most colourful first.
    const byChroma = (list: typeof cols) => [...list].sort((a, b) => b.lch.c - a.lch.c);
    const without = (drop: (typeof cols)[number] | undefined) => {
        const rest = cols.filter((c) => c !== drop);
        return byChroma(rest.length ? rest : cols);
    };
    const s = clamp(backdrop.strength, 0, 1);

    const inkL: Lch = darkest.l < 0.32 ? { l: Math.min(darkest.l, 0.24), c: Math.min(darkest.c, 0.05), h: darkest.h } : { l: 0.23, c: Math.min(darkest.c * 0.3, 0.03), h: darkest.h };
    const inkD: Lch = { l: 0.91, c: Math.min(lightest.c * 0.4, 0.03), h: lightest.h };

    let paperL: Lch, paperD: Lch, lightAccents: typeof cols, darkAccents: typeof cols;
    const chosen = typeof backdrop.source === "number" ? cols[backdrop.source] : undefined;
    if (backdrop.source === "plain") {
        paperL = NEUTRAL_LIGHT;
        paperD = NEUTRAL_DARK;
        lightAccents = darkAccents = byChroma(cols);
    } else if (chosen) {
        // The chosen colour, kept light enough (or dark enough) for text on top of it.
        const c = chosen.lch;
        paperL = toward(NEUTRAL_LIGHT, { l: clamp(c.l, 0.8, 0.97), c: c.c, h: c.h }, s);
        paperD = toward(NEUTRAL_DARK, { l: clamp(c.l, 0.14, 0.3), c: Math.min(c.c, 0.09), h: c.h }, s);
        // Drop it from the accents once it dominates the page, or it would vanish into the paper.
        lightAccents = darkAccents = s > 0.4 ? without(chosen) : byChroma(cols);
    } else {
        // Auto. Light: a genuinely pale colour in the combination becomes the paper itself.
        const paleIsPaper = lightest.l > 0.86 && cols.length > 1;
        const autoL: Lch = paleIsPaper
            ? { l: clamp(lightest.l, 0.89, 0.95), c: Math.min(lightest.c, 0.05), h: lightest.h }
            : { l: 0.925, c: Math.min(lightest.c * 0.25, 0.02), h: lightest.h };
        paperL = toward(NEUTRAL_LIGHT, autoL, s);
        lightAccents = paleIsPaper && s > 0.4 ? without(byLight[0]) : byChroma(cols);
        // Dark: a deep paper tinted by the darkest colour.
        paperD = toward(NEUTRAL_DARK, { l: 0.18, c: Math.min(darkest.c * 0.35, 0.025), h: darkest.h }, s);
        darkAccents = byChroma(cols);
    }

    const build = (paper: Lch, ink: Lch, accents: typeof cols, dir: 1 | -1, ruleAlpha: number): Theme => {
        const paperRgb = oklchToRgb(paper);
        const inkRgb = fit(ink, paperRgb, 10, dir);
        const pick = (i: number) => accents[i % accents.length].lch;
        // Text needs 4.5:1; aim for 4.6 so rounding to hex can't drop below it.
        const [a1, a2, a3] = [0, 1, 2].map((i) => toHex(fit(pick(i), paperRgb, 4.6, dir)));
        return {
            paper: toHex(paperRgb),
            ink: toHex(inkRgb),
            sub: toHex(fit(mix(rgbToOklch(inkRgb), paper, 0.4), paperRgb, 4.8, dir)),
            rule: toRgba(inkRgb, ruleAlpha),
            "on-accent": toHex(paperRgb),
            accent: a1,
            "accent-2": a2,
            "accent-3": a3,
        };
    };

    return {
        light: build(paperL, inkL, lightAccents, -1, 0.2),
        dark: build(paperD, inkD, darkAccents, 1, 0.18),
    };
}

const decls = (t: Theme) => TOKENS.map((k) => `--color-${k}:${t[k]};`).join("");
const css = (light: Theme, dark: Theme) => `:root{${decls(light)}}:root.new-dark{${decls(dark)}}`;

/** CSS that overrides the theme tokens; unlayered, so it wins over Tailwind's @theme values. */
export function themeCss(ids: readonly number[], backdrop: Backdrop = DEFAULT_BACKDROP): string {
    const { light, dark } = deriveThemes(ids, backdrop);
    return css(light, dark);
}

/**
 * The site's palette when nothing is picked: a different combination per mode.
 * index.css carries the same values so a first visit paints correctly before any script runs.
 */
export const DEFAULTS = {
    light: { n: 338, backdrop: { source: "auto", strength: 0.85 } },
    dark: { n: 286, backdrop: { source: "auto", strength: 0.05 } },
} as const satisfies Record<"light" | "dark", { n: number; backdrop: Backdrop }>;

const defaultCss = () =>
    css(
        deriveThemes(COMBINATIONS[DEFAULTS.light.n - 1], DEFAULTS.light.backdrop).light,
        deriveThemes(COMBINATIONS[DEFAULTS.dark.n - 1], DEFAULTS.dark.backdrop).dark,
    );

// ---- Selected combination + backdrop: persisted, applied as a <style> element, observable from React ----

export const COMBINATION_COUNT = COMBINATIONS.length;
const KEY = "palette";
const BACKDROP_KEY = "paletteBackdrop";
const CSS_KEY = "paletteCss"; // read by the inline script in index.html so the palette applies before first paint
const STYLE_ID = "palette-theme";

export type PaletteState = { n: number | null; backdrop: Backdrop };

function readN(): number | null {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 1 && n <= COMBINATION_COUNT ? n : null;
}

function readBackdrop(n: number | null): Backdrop {
    try {
        const b = JSON.parse(localStorage.getItem(BACKDROP_KEY) ?? "null") as Partial<Backdrop> | null;
        const size = n === null ? 0 : COMBINATIONS[n - 1].length;
        const source =
            b?.source === "plain" || b?.source === "auto" ? b.source : Number.isInteger(b?.source) && (b!.source as number) >= 0 && (b!.source as number) < size ? (b!.source as number) : "auto";
        const strength = typeof b?.strength === "number" && Number.isFinite(b.strength) ? clamp(b.strength, 0, 1) : 1;
        return { source, strength };
    } catch {
        return DEFAULT_BACKDROP;
    }
}

const initialN = readN();
let state: PaletteState = { n: initialN, backdrop: readBackdrop(initialN) };
const listeners = new Set<() => void>();

function apply({ n, backdrop }: PaletteState) {
    let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
    localStorage.setItem(BACKDROP_KEY, JSON.stringify(backdrop));
    // No pick: the per-mode defaults (derived here too, so they can't drift from the derivation).
    const css = n === null ? defaultCss() : themeCss(COMBINATIONS[n - 1], backdrop);
    if (n === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(n));
    if (!el) {
        el = document.createElement("style");
        el.id = STYLE_ID;
        document.head.appendChild(el);
    }
    el.textContent = css;
    localStorage.setItem(CSS_KEY, css);
}

// Recompute on load so a stale cached stylesheet (from an older derivation) is replaced.
apply(state);

function update(next: PaletteState) {
    state = next;
    apply(state);
    listeners.forEach((l) => l());
}

export const paletteStore = {
    get: () => state,
    /** Select combination `n` (1–348), or `null` for the site's defaults (see DEFAULTS). */
    set(n: number | null) {
        // A specific colour only means something within its own combination; auto / plain and the strength carry over.
        const backdrop = typeof state.backdrop.source === "number" ? { ...state.backdrop, source: "auto" as const } : state.backdrop;
        update({ n, backdrop });
    },
    setBackdrop(b: Partial<Backdrop>) {
        update({ ...state, backdrop: { ...state.backdrop, ...b } });
    },
    subscribe(l: () => void) {
        listeners.add(l);
        return () => listeners.delete(l);
    },
};

export const usePalette = () => useSyncExternalStore(paletteStore.subscribe, paletteStore.get);
