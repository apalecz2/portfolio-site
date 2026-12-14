/** Small colour toolkit: print CMYK → sRGB, OKLCH for perceptual edits, WCAG contrast. */

export type Rgb = [r: number, g: number, b: number]; // sRGB, 0–1
export type Lch = { l: number; c: number; h: number }; // OKLCH, l 0–1, h in degrees

/**
 * Approximate a printed CMYK swatch. Naive `255·(1−C)(1−K)` gives neon screen colours;
 * instead each ink filters light like a real process ink, so mixes land in a print-like gamut.
 */
const INKS: readonly Rgb[] = [
    [0 / 255, 174 / 255, 239 / 255], // cyan
    [236 / 255, 0 / 255, 140 / 255], // magenta
    [255 / 255, 242 / 255, 0 / 255], // yellow
    [35 / 255, 31 / 255, 32 / 255], // black
];

export function cmykToRgb(cmyk: readonly number[]): Rgb {
    const out: Rgb = [1, 1, 1];
    cmyk.forEach((pct, i) => {
        const a = pct / 100;
        for (let ch = 0; ch < 3; ch++) out[ch] *= 1 - a * (1 - INKS[i][ch]);
    });
    return out;
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function rgbToOklch([r, g, b]: Rgb): Lch {
    const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
    const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
    const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
    return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

/** Unclamped conversion; channels outside 0–1 mean the colour is out of sRGB gamut. */
function oklchToRgbRaw({ l, c, h }: Lch): Rgb {
    const hr = (h * Math.PI) / 180;
    const A = c * Math.cos(hr);
    const B = c * Math.sin(hr);
    const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
    return [
        toGamma(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
        toGamma(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
        toGamma(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
    ];
}

const inGamut = (rgb: Rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** OKLCH → sRGB, keeping lightness and hue and reducing chroma until the colour fits. */
export function oklchToRgb(lch: Lch): Rgb {
    let rgb = oklchToRgbRaw(lch);
    if (!inGamut(rgb)) {
        let lo = 0;
        let hi = lch.c;
        for (let i = 0; i < 20; i++) {
            const mid = (lo + hi) / 2;
            if (inGamut(oklchToRgbRaw({ ...lch, c: mid }))) lo = mid;
            else hi = mid;
        }
        rgb = oklchToRgbRaw({ ...lch, c: lo });
    }
    return rgb.map(clamp01) as Rgb;
}

export const toHex = (rgb: Rgb) => "#" + rgb.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();

export const toRgba = (rgb: Rgb, alpha: number) => `rgba(${rgb.map((v) => Math.round(clamp01(v) * 255)).join(", ")}, ${alpha})`;

const luminance = ([r, g, b]: Rgb) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

export function contrast(a: Rgb, b: Rgb): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}
