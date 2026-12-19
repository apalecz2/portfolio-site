import type { FxField, FxFrame, FxLook } from "./types";

/* ---------- shared helpers ---------- */

/** Bilinear height (0..1) at a page point; 0 off the field. */
export function sampler(f: FxField): (x: number, y: number) => number {
    const { x0, y0, nx, ny, cell, data } = f;
    const inv = 1 / cell, k255 = 1 / 255;
    return (x, y) => {
        const fx = (x - x0) * inv, fy = (y - y0) * inv;
        if (!(fx >= 0 && fy >= 0 && fx < nx - 1 && fy < ny - 1)) return 0;
        const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * nx + i;
        const a = data[k], b = data[k + 1], c = data[k + nx], d = data[k + nx + 1];
        return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) * k255;
    };
}

/** Deterministic noise in [0, 1) per integer cell and time step. */
function rnd(i: number, j: number, t: number): number {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(t, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}

/**
 * Whether a cell is shown at mask amount `a`: a dissolve that follows the amount, flickering
 * frame to frame in proportion to `shimmer` (0 = a steady dissolve, 1 = fully sparkling).
 */
function revealed(a: number, i: number, j: number, tick: number, shimmer: number): boolean {
    if (a >= 1) return true;
    const steady = rnd(i, j, 0);
    return steady + (rnd(i, j, tick) - steady) * shimmer < a;
}

/** Time step for flicker: `perSecond` changes a second; 0 holds still. */
const flickerTick = (time: number, perSecond: number) => (perSecond > 0 ? Math.floor((time * perSecond) / 1000) : 0);

/* ---------- ASCII ---------- */

export type AsciiSettings = {
    /** Font size (px); cells are about 0.6 × 1.15 of it. */
    size: number;
    /** 0 = contour lines only, 1 = every land cell shaded with characters. */
    density: number;
    /** Index into ASCII_SETS. */
    set: number;
    /** Draw contour lines as - | / \ characters. */
    lines: boolean;
    /** 0..1 flicker and scrambling in the transition. */
    shimmer: number;
    /** Flicker changes per second in the transition; 0 holds still. */
    flicker: number;
};

/** Fill characters light → heavy, and line characters for slopes - \ | /. */
export const ASCII_SETS = [
    { name: "Classic", fill: ".:-=+*#%@", lines: "-\\|/" },
    { name: "Blocks", fill: "░▒▓█", lines: "─╲│╱" },
    { name: "Binary", fill: "01", lines: "-\\|/" },
    { name: "Dots", fill: "·∙•●", lines: "-\\|/" },
];

// Atlas rows: index lines, minor lines, fill. Each a step lighter.
const ROW_ALPHA = [1, 0.72, 0.42];

export function asciiLook(S: AsciiSettings): FxLook {
    const set = ASCII_SETS[Math.max(0, Math.min(ASCII_SETS.length - 1, Math.round(S.set)))];
    const glyphs = [...new Set([...set.fill, ...set.lines])];
    const fillIdx = [...set.fill].map((c) => glyphs.indexOf(c));
    const lineIdx = [...set.lines].map((c) => glyphs.indexOf(c));
    const size = Math.max(4, S.size);
    const cw = Math.max(3, Math.round(size * 0.62)), ch = Math.max(4, Math.round(size * 1.15));
    const density = Math.max(0, Math.min(1, S.density)), shimmer = Math.max(0, Math.min(1, S.shimmer));

    let atlas: HTMLCanvasElement | null = null, atlasKey = "", aw = 0, ah = 0;
    const buildAtlas = (ink: string, dpr: number) => {
        const key = `${ink}|${dpr}`;
        if (atlas && key === atlasKey) return atlas;
        aw = Math.ceil(cw * dpr);
        ah = Math.ceil(ch * dpr);
        atlas = document.createElement("canvas");
        atlas.width = aw * glyphs.length;
        atlas.height = ah * ROW_ALPHA.length;
        const g = atlas.getContext("2d")!;
        g.font = `${size * dpr}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        // Glyphs are drawn in white and then recoloured: browsers thin text drawn in dark colours
        // (about 30% less ink in Chrome), which made the ASCII fainter in light mode than in dark.
        g.fillStyle = "#fff";
        ROW_ALPHA.forEach((alpha, r) => {
            g.globalAlpha = alpha;
            glyphs.forEach((c, i) => g.fillText(c, i * aw + aw / 2, r * ah + ah / 2));
        });
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-in"; // keep each pixel's coverage, take the ink's colour
        g.fillStyle = ink;
        g.fillRect(0, 0, atlas.width, atlas.height);
        g.globalCompositeOperation = "source-over";
        atlasKey = key;
        return atlas;
    };

    return {
        draw({ ctx, source, mask, left, top, dpr, ink, time }: FxFrame) {
            const img = buildAtlas(ink, dpr);
            const h = sampler(source.field);
            const { sea, every } = source, step = Math.max(0.005, source.step);
            const lvl = (v: number) => (v < sea ? -1 : Math.floor((v - sea) / step));
            const tick = flickerTick(time, S.flicker);
            const b = mask.bounds;
            const i0 = Math.floor(b.x0 / cw), i1 = Math.ceil(b.x1 / cw);
            const j0 = Math.floor(b.y0 / ch), j1 = Math.ceil(b.y1 / ch);

            for (let j = j0; j < j1; j++) {
                const y = j * ch, cy = y + ch / 2;
                for (let i = i0; i < i1; i++) {
                    const x = i * cw;
                    const a = mask.amount(x + cw / 2, cy);
                    if (a <= 0 || !revealed(a, i, j, tick, shimmer)) continue;

                    const h00 = h(x, y), h10 = h(x + cw, y), h01 = h(x, y + ch), h11 = h(x + cw, y + ch);
                    if (Math.max(h00, h10, h01, h11) <= sea) continue;

                    let g = -1, row = 2;
                    if (S.lines) {
                        const l00 = lvl(h00), l10 = lvl(h10), l01 = lvl(h01), l11 = lvl(h11);
                        const lo = Math.min(l00, l10, l01, l11), hi = Math.max(l00, l10, l01, l11);
                        if (lo !== hi) {
                            // A contour crosses this cell: pick the character that follows its slope.
                            const gx = h10 + h11 - h00 - h01, gy = h01 + h11 - h00 - h10;
                            let th = Math.atan2(gx, -gy);
                            if (th < 0) th += Math.PI;
                            g = lineIdx[Math.round(th / (Math.PI / 4)) % 4];
                            row = 1;
                            for (let L = lo + 1; L <= hi; L++) if (L % every === 0) row = 0;
                        }
                    }
                    if (g < 0) {
                        const v = ((h00 + h10 + h01 + h11) / 4 - sea) / (1 - sea);
                        const t = density > 0 ? (v - (1 - density)) / density : -1;
                        if (t < 0) continue;
                        g = fillIdx[Math.min(fillIdx.length - 1, Math.floor(t * fillIdx.length))];
                    }
                    // Scramble characters in the transition.
                    if (a < 1 && rnd(i, j, tick + 99991) < shimmer * (1 - a)) g = Math.floor(rnd(i, j, tick + 7) * glyphs.length);

                    ctx.drawImage(img, g * aw, row * ah, aw, ah, Math.round((x - left) * dpr), Math.round((y - top) * dpr), aw, ah);
                }
            }
        },
    };
}

/* ---------- dither ---------- */

export type DitherSettings = {
    /** Size of one dither pixel (px). */
    size: number;
    /** Index into DITHER_PATTERNS. */
    pattern: number;
    /** 0 height, 1 relief shading, 2 terraces between contour lines. */
    tone: number;
    contrast: number;
    /** -0.5..0.5 added to the tone. */
    brightness: number;
    /** 0..1 flicker in the transition. */
    shimmer: number;
    /** Flicker changes per second in the transition; 0 holds still. */
    flicker: number;
};

export const DITHER_PATTERNS = ["Bayer 2", "Bayer 4", "Bayer 8", "Noise"];
export const DITHER_TONES = ["Height", "Relief", "Terraces"];

/** Ordered-dither thresholds in (0, 1) for an n×n Bayer matrix (n a power of 2). */
function bayer(n: number): Float32Array {
    let m = [0], s = 1;
    while (s < n) {
        const next = new Array<number>(4 * s * s);
        for (let y = 0; y < s; y++)
            for (let x = 0; x < s; x++) {
                const v = 4 * m[y * s + x];
                next[y * 2 * s + x] = v;
                next[y * 2 * s + x + s] = v + 2;
                next[(y + s) * 2 * s + x] = v + 3;
                next[(y + s) * 2 * s + x + s] = v + 1;
            }
        m = next;
        s *= 2;
    }
    return Float32Array.from(m, (v) => (v + 0.5) / (n * n));
}

/** CSS colour → little-endian RGBA word for ImageData. */
const inkCache = new Map<string, number>();
function packInk(ink: string): number {
    let v = inkCache.get(ink);
    if (v === undefined) {
        const c = document.createElement("canvas");
        c.width = c.height = 1;
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.fillStyle = ink;
        g.fillRect(0, 0, 1, 1);
        const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
        v = ((255 << 24) | (b << 16) | (gr << 8) | r) >>> 0;
        if (inkCache.size > 16) inkCache.clear(); // colours only pile up during theme transitions
        inkCache.set(ink, v);
    }
    return v;
}

export function ditherLook(S: DitherSettings): FxLook {
    const ps = Math.max(1, Math.round(S.size));
    const pattern = Math.max(0, Math.min(DITHER_PATTERNS.length - 1, Math.round(S.pattern)));
    const n = [2, 4, 8, 0][pattern], mat = n ? bayer(n) : null, mask = n - 1;
    const tone = Math.round(S.tone), shimmer = Math.max(0, Math.min(1, S.shimmer));
    const buf = document.createElement("canvas");
    const bctx = buf.getContext("2d")!;
    let image: ImageData | null = null, words: Uint32Array | null = null;

    return {
        draw({ ctx, source, mask: m, left, top, dpr, ink, time }: FxFrame) {
            const b = m.bounds;
            const X0 = Math.floor(b.x0 / ps), X1 = Math.ceil(b.x1 / ps);
            const Y0 = Math.floor(b.y0 / ps), Y1 = Math.ceil(b.y1 / ps);
            const w = X1 - X0, hgt = Y1 - Y0;
            if (w <= 0 || hgt <= 0) return;
            if (!image || image.width !== w || image.height !== hgt) {
                if (buf.width < w) buf.width = w;
                if (buf.height < hgt) buf.height = hgt;
                image = bctx.createImageData(w, hgt);
                words = new Uint32Array(image.data.buffer);
            } else words!.fill(0);
            const out = words!, color = packInk(ink);

            const h = sampler(source.field);
            const { sea, every } = source, step = Math.max(0.005, source.step);
            const e = source.field.cell * 1.5, slope = 3 / e; // relief: gradient over ±e px
            const levels = Math.max(1, Math.ceil((1 - sea) / step));
            const lx = -0.55, ly = -0.65, lz = 0.52; // light from the upper left
            const tick = flickerTick(time, S.flicker);

            for (let py = 0; py < hgt; py++) {
                const gy = Y0 + py, y = gy * ps + ps / 2;
                for (let px = 0; px < w; px++) {
                    const gx = X0 + px, x = gx * ps + ps / 2;
                    const a = m.amount(x, y);
                    if (a <= 0) continue;
                    const v0 = h(x, y);
                    if (v0 <= sea) continue;
                    if (!revealed(a, gx, gy, tick, shimmer)) continue;

                    const height = (v0 - sea) / (1 - sea);
                    let v: number;
                    if (tone === 1) {
                        const nx = -(h(x + e, y) - h(x - e, y)) * slope, ny = -(h(x, y + e) - h(x, y - e)) * slope;
                        const shade = (nx * lx + ny * ly + lz) / Math.sqrt(nx * nx + ny * ny + 1);
                        // Flat ground sits lightly; sunlit slopes and peaks carry the ink.
                        v = 0.2 + 0.55 * height + 0.9 * (shade - 0.52);
                    } else if (tone === 2) {
                        const k = Math.floor((v0 - sea) / step);
                        v = (k + 1) / levels + (k % every === 0 ? 0.12 : 0);
                    } else v = height;
                    v = ((v - 0.5) * S.contrast + 0.5 + S.brightness) * Math.min(1, height * 4); // feather the coast

                    let thr = mat ? mat[(gy & mask) * n + (gx & mask)] : rnd(gx, gy, 3);
                    if (a < 1) thr += shimmer * (1 - a) * (rnd(gx, gy, tick + 31) - 0.5);
                    if (v > thr) out[py * w + px] = color;
                }
            }
            bctx.putImageData(image!, 0, 0);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(buf, 0, 0, w, hgt, Math.round((X0 * ps - left) * dpr), Math.round((Y0 * ps - top) * dpr), w * ps * dpr, hgt * ps * dpr);
        },
    };
}
