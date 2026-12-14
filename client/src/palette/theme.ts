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
    while (contrast(rgb, bg) < target && lch.l > 0.02 && lch.l < 0.98) {
        lch = { ...lch, l: lch.l + dir * 0.01 };
        rgb = oklchToRgb(lch);
    }
    return rgb;
}

const mix = (a: Lch, b: Lch, t: number): Lch => ({ l: a.l + (b.l - a.l) * t, c: a.c + (b.c - a.c) * t, h: a.h });

/**
 * Turn a combination into the site's light (paper) and dark (darkroom) tokens.
 * Accents keep each colour's hue and chroma and only move in lightness until they read as text (4.5:1).
 * Paper and ink borrow the hue of the combination's lightest and darkest colours, kept quiet enough for long reading.
 */
export function deriveThemes(ids: readonly number[]): { light: Theme; dark: Theme } {
    const cols = ids.map((id) => ({ id, lch: rgbToOklch(COLOR_RGB[id - 1]) }));
    const byLight = [...cols].sort((a, b) => b.lch.l - a.lch.l);
    const lightest = byLight[0].lch;
    const darkest = byLight[byLight.length - 1].lch;
    // Grey, black and white make weak accents; put the most colourful first.
    const byChroma = (list: typeof cols) => [...list].sort((a, b) => b.lch.c - a.lch.c);

    // Light: a genuinely pale colour in the combination becomes the paper itself.
    const paleIsPaper = lightest.l > 0.86 && cols.length > 1;
    const paperL: Lch = paleIsPaper
        ? { l: Math.min(Math.max(lightest.l, 0.89), 0.95), c: Math.min(lightest.c, 0.05), h: lightest.h }
        : { l: 0.925, c: Math.min(lightest.c * 0.25, 0.02), h: lightest.h };
    const inkL: Lch = darkest.l < 0.32 ? { l: Math.min(darkest.l, 0.24), c: Math.min(darkest.c, 0.05), h: darkest.h } : { l: 0.23, c: Math.min(darkest.c * 0.3, 0.03), h: darkest.h };
    const lightAccents = byChroma(paleIsPaper ? cols.filter((c) => c.lch !== lightest) : cols);

    // Dark: a deep paper tinted by the darkest colour, light ink tinted by the lightest.
    const paperD: Lch = { l: 0.18, c: Math.min(darkest.c * 0.35, 0.025), h: darkest.h };
    const inkD: Lch = { l: 0.91, c: Math.min(lightest.c * 0.4, 0.03), h: lightest.h };
    const darkAccents = byChroma(cols);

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

/** CSS that overrides the theme tokens; unlayered, so it wins over Tailwind's @theme values. */
export function themeCss(ids: readonly number[]): string {
    const { light, dark } = deriveThemes(ids);
    const decls = (t: Theme) => TOKENS.map((k) => `--color-${k}:${t[k]};`).join("");
    return `:root{${decls(light)}}:root.new-dark{${decls(dark)}}`;
}

// ---- Selected combination: persisted, applied as a <style> element, observable from React ----

export const COMBINATION_COUNT = COMBINATIONS.length;
const KEY = "palette";
const CSS_KEY = "paletteCss"; // read by the inline script in index.html so the palette applies before first paint
const STYLE_ID = "palette-theme";

function read(): number | null {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 1 && n <= COMBINATION_COUNT ? n : null;
}

let current = read();
const listeners = new Set<() => void>();

function apply(n: number | null) {
    let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
    if (n === null) {
        el?.remove();
        localStorage.removeItem(KEY);
        localStorage.removeItem(CSS_KEY);
        return;
    }
    const css = themeCss(COMBINATIONS[n - 1]);
    if (!el) {
        el = document.createElement("style");
        el.id = STYLE_ID;
        document.head.appendChild(el);
    }
    el.textContent = css;
    localStorage.setItem(KEY, String(n));
    localStorage.setItem(CSS_KEY, css);
}

// Recompute on load so a stale cached stylesheet (from an older derivation) is replaced.
apply(current);

export const paletteStore = {
    get: () => current,
    /** Select combination `n` (1–348), or `null` for the site's original palette. */
    set(n: number | null) {
        current = n;
        apply(n);
        listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
        listeners.add(l);
        return () => listeners.delete(l);
    },
};

export const usePalette = () => useSyncExternalStore(paletteStore.subscribe, paletteStore.get);
