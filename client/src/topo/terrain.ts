import type { TopoParams } from "./params";

/*
 * One heightfield covers the whole page. Islands are raised areas placed in open space,
 * an optional "continent" layer joins them up, and height is pushed below sea level
 * near text so contour lines never run under content. Pure functions: runs in a worker.
 */

/* ---------- seeded randomness ---------- */

export function hash(a: number, b: number): number {
    let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b + 0x632be5ab) | 0, 0xc2b2ae35);
    h ^= h >>> 16;
    h = Math.imul(h, 0x7feb352d);
    h ^= h >>> 15;
    return h >>> 0;
}

export function mulberry32(seed: number): () => number {
    let a = seed | 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/* ---------- 2D simplex noise, roughly in [-1, 1] ---------- */

type Noise2 = (x: number, y: number) => number;
const GX = [1, -1, 1, -1, 1, -1, 0, 0];
const GY = [1, 1, -1, -1, 0, 0, 1, -1];
const F2 = 0.5 * (Math.sqrt(3) - 1);
const G2 = (3 - Math.sqrt(3)) / 6;
const noiseCache = new Map<number, Noise2>();

function getNoise(seed: number): Noise2 {
    const hit = noiseCache.get(seed);
    if (hit) return hit;
    const rand = mulberry32(hash(seed, 0x51ed));
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]];
    }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

    const noise: Noise2 = (xin, yin) => {
        const s = (xin + yin) * F2;
        const i = Math.floor(xin + s), j = Math.floor(yin + s);
        const t = (i + j) * G2;
        const x0 = xin - (i - t), y0 = yin - (j - t);
        const i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
        const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
        const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
        const ii = i & 255, jj = j & 255;
        let n = 0;
        let t0 = 0.5 - x0 * x0 - y0 * y0;
        if (t0 > 0) {
            const g = perm[ii + perm[jj]] & 7;
            t0 *= t0;
            n += t0 * t0 * (GX[g] * x0 + GY[g] * y0);
        }
        let t1 = 0.5 - x1 * x1 - y1 * y1;
        if (t1 > 0) {
            const g = perm[ii + i1 + perm[jj + j1]] & 7;
            t1 *= t1;
            n += t1 * t1 * (GX[g] * x1 + GY[g] * y1);
        }
        let t2 = 0.5 - x2 * x2 - y2 * y2;
        if (t2 > 0) {
            const g = perm[ii + 1 + perm[jj + 1]] & 7;
            t2 *= t2;
            n += t2 * t2 * (GX[g] * x2 + GY[g] * y2);
        }
        return 70 * n;
    };
    noiseCache.set(seed, noise);
    return noise;
}

function fbm(noise: Noise2, x: number, y: number, octaves: number): number {
    let f = 1, a = 1, sum = 0, norm = 0;
    for (let o = 0; o < octaves; o++) {
        sum += a * noise(x * f, y * f);
        norm += a;
        f *= 2;
        a *= 0.5;
    }
    return sum / norm;
}

const smoothstep = (e0: number, e1: number, x: number) => {
    if (e1 <= e0) return x >= e0 ? 1 : 0;
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- types ---------- */

export type TopoInput = {
    W: number;
    H: number;
    /** Viewport height, for reference. */
    vh: number;
    /** Text and other content, as flat x,y,w,h quads in page px. */
    text: Float32Array;
    /** Divider lines (borders), same format; only obstacles when avoidRules is on. */
    rules: Float32Array;
    params: TopoParams;
    /** Also return the heightfield (for effects that redraw the terrain another way). */
    wantField?: boolean;
};

/** The heightfield as bytes (0 = sea, 255 = highest), on a grid of `cell` px starting at x0, y0. */
export type TopoField = { x0: number; y0: number; nx: number; ny: number; cell: number; data: Uint8Array };

export type Island = { id: number; cx: number; cy: number; a: number; b: number };

/** `y1` is the lowest point any of the band's contours reach (they may run past the band). */
export type TopoBand = { y: number; y1?: number; minor: string; index: string };

export type TopoOutput = {
    W: number;
    H: number;
    /** Contours grouped by the horizontal band they start in, minor and index lines separately. */
    bands: TopoBand[];
    islands: Island[];
    mode: "margins" | "whitespace";
    points: number;
    ms: number;
    field?: TopoField;
};

type Grid = { x0: number; y0: number; nx: number; ny: number; cell: number };

/* ---------- distance to content ---------- */

/** Approximate Euclidean distance (px) from each grid node to the nearest obstacle rectangle. */
function distanceField(g: Grid, quads: Float32Array[]): Float32Array {
    const { x0, y0, nx, ny, cell } = g;
    const D = new Float32Array(nx * ny).fill(1e9);
    for (const q of quads) {
        for (let r = 0; r + 3 < q.length; r += 4) {
            const i0 = Math.max(0, Math.floor((q[r] - x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((q[r] + q[r + 2] - x0) / cell));
            const j0 = Math.max(0, Math.floor((q[r + 1] - y0) / cell)), j1 = Math.min(ny - 1, Math.ceil((q[r + 1] + q[r + 3] - y0) / cell));
            for (let j = j0; j <= j1; j++) D.fill(0, j * nx + i0, j * nx + i1 + 1);
        }
    }
    chamfer(D, nx, ny, cell);
    return D;
}

/**
 * Morphological closing on a distance field: gaps narrower than ~2r between obstacles
 * (paragraph and list spacing) become part of the block, so terrain never pokes into them.
 */
function closeGaps(g: Grid, D: Float32Array, r: number): Float32Array {
    if (r <= 0) return D;
    const { nx, ny, cell } = g;
    // E: distance from inside the r-dilated region to its outside.
    const E = new Float32Array(D.length);
    for (let k = 0; k < D.length; k++) E[k] = D[k] > r ? 0 : 1e9;
    chamfer(E, nx, ny, cell);
    const out = new Float32Array(D.length);
    for (let k = 0; k < D.length; k++) out[k] = D[k] > r ? D[k] : Math.max(0, r - E[k]);
    return out;
}

/** In-place two-pass chamfer distance transform (zeros are sources). */
function chamfer(D: Float32Array, nx: number, ny: number, cell: number) {
    const a = cell, d = cell * Math.SQRT2;
    for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
            const k = j * nx + i;
            let v = D[k];
            if (i > 0) v = Math.min(v, D[k - 1] + a);
            if (j > 0) {
                v = Math.min(v, D[k - nx] + a);
                if (i > 0) v = Math.min(v, D[k - nx - 1] + d);
                if (i < nx - 1) v = Math.min(v, D[k - nx + 1] + d);
            }
            D[k] = v;
        }
    }
    for (let j = ny - 1; j >= 0; j--) {
        for (let i = nx - 1; i >= 0; i--) {
            const k = j * nx + i;
            let v = D[k];
            if (i < nx - 1) v = Math.min(v, D[k + 1] + a);
            if (j < ny - 1) {
                v = Math.min(v, D[k + nx] + a);
                if (i < nx - 1) v = Math.min(v, D[k + nx + 1] + d);
                if (i > 0) v = Math.min(v, D[k + nx - 1] + d);
            }
            D[k] = v;
        }
    }
}

const screenScale = (W: number) => (W < 760 ? 0.6 : W < 1100 ? 0.8 : 1);

/* ---------- placement: whitespace ---------- */

/**
 * Greedy largest-empty-ellipse packing: repeatedly take the open point farthest from
 * text, screen edges and earlier islands, and fit the biggest ellipse that keeps its
 * coast clear, stretching it along whichever axis the space runs.
 */
function placeWhitespace(g: Grid, Dtext: Float32Array, W: number, H: number, vh: number, P: TopoParams, s: number): Island[] {
    const { x0, y0, nx, ny, cell } = g;
    const clear = (P.textClear + P.textFade * 0.5) * s;
    const m = P.edgeMargin;
    // Free radius: how big a circle centred here could be.
    const A = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) {
        const y = y0 + j * cell;
        for (let i = 0; i < nx; i++) {
            const x = x0 + i * cell;
            A[j * nx + i] = Math.min(Dtext[j * nx + i] - clear, x - m, W - m - x, y - m, H - m - y);
        }
    }
    const at = (x: number, y: number) => {
        const i = Math.round((x - x0) / cell), j = Math.round((y - y0) / cell);
        return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : A[j * nx + i];
    };
    // The island's coast sits at roughly 80% of its ellipse, so a slightly tight fit still reads clear.
    const fits = (cx: number, cy: number, a: number, b: number) => {
        for (let t = 0; t < 28; t++) {
            const ang = (t / 28) * Math.PI * 2;
            if (at(cx + a * 0.86 * Math.cos(ang), cy + b * 0.86 * Math.sin(ang)) < 0) return false;
        }
        return true;
    };

    const sMin = Math.min(P.sizeMin, P.sizeMax) * s, sMax = Math.max(P.sizeMin, P.sizeMax) * s;
    const minR = (P.minSize * s) / 2;
    const islands: Island[] = [];

    for (let iter = 0; iter < P.maxIslands * 6 && islands.length < P.maxIslands; iter++) {
        let best = -1, bestV = -Infinity;
        for (let k = 0; k < A.length; k++) if (A[k] > bestV) { bestV = A[k]; best = k; }
        if (best < 0 || bestV < minR) break;
        const cx = x0 + (best % nx) * cell, cy = y0 + Math.floor(best / nx) * cell;

        // Density cap: if this screenful already has enough islands, rule out this band and look elsewhere.
        if (islands.filter((o) => Math.abs(o.cy - cy) < vh / 2).length >= P.perScreen) {
            const r = Math.max(bestV, 24);
            const j0 = Math.max(0, Math.floor((cy - r - y0) / cell)), j1 = Math.min(ny - 1, Math.ceil((cy + r - y0) / cell));
            A.fill(-1, j0 * nx, (j1 + 1) * nx);
            continue;
        }

        const rng = mulberry32(hash(P.seed, iter + 1));
        const target = lerp(sMin, sMax, Math.pow(rng(), 1.3)) / 2;
        const ar = Math.exp(rng() * Math.log(Math.max(1, P.aspect)));
        const r0 = Math.min(bestV, target);
        // Aim for the drawn proportions; when space forced it small, stretch to recover some area.
        const longGoal = Math.min(Math.max(r0 * ar, Math.min(target * target / r0, r0 * P.maxAspect)), sMax / 2);

        let a = r0, b = r0;
        const horiz = rng() < 0.5;
        for (const axis of horiz ? [0, 1] : [1, 0]) {
            let long = r0;
            while (long + 4 <= longGoal && (axis === 0 ? fits(cx, cy, long + 4, r0) : fits(cx, cy, r0, long + 4))) long += 4;
            if (long > Math.max(a, b) + 2) {
                a = axis === 0 ? long : r0;
                b = axis === 0 ? r0 : long;
            }
        }
        islands.push({ id: iter, cx, cy, a, b });

        // Carve the island (plus spacing) out of the free-radius map.
        const gap = P.spacing * s, reach = Math.max(a, b) + gap + bestV;
        const i0 = Math.max(0, Math.floor((cx - reach - x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((cx + reach - x0) / cell));
        const j0 = Math.max(0, Math.floor((cy - reach - y0) / cell)), j1 = Math.min(ny - 1, Math.ceil((cy + reach - y0) / cell));
        const mn = Math.min(a, b);
        for (let j = j0; j <= j1; j++) {
            const dy = (y0 + j * cell - cy) / b;
            for (let i = i0; i <= i1; i++) {
                const dx = (x0 + i * cell - cx) / a;
                const dist = (Math.sqrt(dx * dx + dy * dy) - 1) * mn - gap;
                const k = j * nx + i;
                if (dist < A[k]) A[k] = dist;
            }
        }
    }
    return islands;
}

/* ---------- placement: margins ---------- */

type Box = { x: number; y: number; w: number; h: number };
const hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Alternate islands down the left and right gutters, allowing them to bleed off-screen. */
function placeMargins(text: Float32Array, W: number, H: number, P: TopoParams, s: number): Island[] {
    const pad = P.textClear * s;
    const obs: Box[] = [];
    for (let r = 0; r + 3 < text.length; r += 4) obs.push({ x: text[r] - pad, y: text[r + 1] - pad, w: text[r + 2] + 2 * pad, h: text[r + 3] + 2 * pad });

    const t = Math.min(1, Math.max(0, (W - P.narrowAt) / Math.max(1, P.wideAt - P.narrowAt)));
    const gapSame = lerp(P.gapSameNarrow, P.gapSameWide, t);
    const gapAny = lerp(P.gapAnyNarrow, P.gapAnyWide, t);
    const band = Math.max(W * P.band, 260);
    const g = P.islandGap;

    const placed: (Box & { id: number; side: "L" | "R" })[] = [];
    const free = (b: Box) =>
        !obs.some((o) => hit(b, o)) && !placed.some((p) => hit(b, { x: p.x - g, y: p.y - g, w: p.w + 2 * g, h: p.h + 2 * g }));

    const lastY = { L: -1e9, R: -1e9 };
    let side: "L" | "R" = "R", y0 = 0;
    const sMin = Math.min(P.sizeMin, P.sizeMax), sMax = Math.max(P.sizeMin, P.sizeMax);

    for (let id = 0; id < P.maxIslands * 3 && placed.length < P.maxIslands; id++) {
        const rng = mulberry32(hash(P.seed, id + 1));
        const base = lerp(sMin, sMax, Math.pow(rng(), 1.3)) * s;
        const ar = Math.exp((rng() * 2 - 1) * Math.log(Math.max(1, P.aspect)));
        let found: (Box & { id: number; side: "L" | "R" }) | null = null;

        for (const shrink of [1, 0.75, 0.55]) {
            const w = Math.round(base * Math.sqrt(ar) * shrink), h = Math.round((base / Math.sqrt(ar)) * shrink);
            const order: ("L" | "R")[] = [side, side === "L" ? "R" : "L"];
            for (const sd of order) {
                const minY = Math.max(y0, lastY[sd] + gapSame);
                for (let y = minY; y < H - h * 0.55 && !found; y += 16) {
                    const xs: number[] = [];
                    if (sd === "L") {
                        for (let x = -Math.round(w * P.bleed); x + w * 0.5 <= band; x += 12) if (free({ x, y, w, h })) xs.push(x);
                    } else {
                        for (let x = W - Math.round(w * (1 - P.bleed)); x + w * 0.5 >= W - band; x -= 12) if (free({ x, y, w, h })) xs.push(x);
                    }
                    if (xs.length) found = { x: xs[Math.floor(rng() * xs.length)], y, w, h, id, side: sd };
                }
                if (found) break;
            }
            if (found) break;
        }
        if (!found) continue;
        placed.push(found);
        lastY[found.side] = found.y + found.h;
        y0 = found.y + gapAny;
        side = found.side === "L" ? "R" : "L";
    }
    return placed.map((p) => ({ id: p.id, cx: p.x + p.w / 2, cy: p.y + p.h / 2, a: p.w / 2, b: p.h / 2 }));
}

/* ---------- heightfield ---------- */

type Lobe = { cx: number; cy: number; kx: number; ky: number; peak: number; wx: number; wy: number; rx: number; rxN: number };

function heightfield(g: Grid, Dtext: Float32Array, islands: Island[], P: TopoParams, s: number): Float32Array {
    const { x0, y0, nx, ny, cell } = g;
    const noise = getNoise(P.seed);
    const data = new Float32Array(nx * ny);

    // Turn each island ellipse into a few Gaussian lobes, bucketed by grid row for fast lookup.
    const rows: Lobe[][] = Array.from({ length: ny }, () => []);
    // Continent land is confined to within `reach` island-sizes of an island, relaxing to everywhere as connect → 1.
    // q is in lobe-sigma units (σ ≈ 0.19 × island width), so 14·R² puts proximity 1/e at R island widths.
    const reachOn = P.reach > 0 && P.connect > 0, reachK = reachOn ? Math.max(1, 2.9 * P.reach) : 1;
    const reachInv = reachOn ? 1 / (14 * P.reach * P.reach) : 0, reachRelax = smoothstep(0.7, 1, P.connect);
    const lo = Math.round(Math.min(P.lobesMin, P.lobesMax)), hi = Math.round(Math.max(P.lobesMin, P.lobesMax));
    for (const isl of islands) {
        const rng = mulberry32(hash(P.seed, 7919 + isl.id));
        const w = 2 * isl.a, h = 2 * isl.b;
        const n = lo + Math.floor(rng() * (hi - lo + 1));
        const elevation = P.elevationMin + (1 - P.elevationMin) * rng();
        for (let i = 0; i < n; i++) {
            const spread = i === 0 ? P.lobeSpread * 0.35 : P.lobeSpread;
            const k = P.lobeSize * (i === 0 ? 1 : 0.55 + 0.45 * rng());
            const sx = Math.max(1, k * w), sy = Math.max(1, k * h);
            const lobe: Lobe = {
                cx: isl.cx + (rng() - 0.5) * 2 * spread * w,
                cy: isl.cy + (rng() - 0.5) * 2 * spread * h,
                kx: 1 / (2 * sx * sx),
                ky: 1 / (2 * sy * sy),
                peak: (i === 0 ? 1 : 0.55 + 0.45 * rng()) * elevation,
                wx: P.coastWarp * w,
                wy: P.coastWarp * h,
                rx: 3.2 * sx + P.coastWarp * w,
                rxN: 3.2 * sx * reachK + P.coastWarp * w,
            };
            const ry = 3.2 * sy * reachK + lobe.wy;
            const j0 = Math.max(0, Math.floor((lobe.cy - ry - y0) / cell)), j1 = Math.min(ny - 1, Math.ceil((lobe.cy + ry - y0) / cell));
            for (let j = j0; j <= j1; j++) rows[j].push(lobe);
        }
    }

    const clear = P.textClear * s, fadeW = P.textFade * s, jitter = P.textJitter * s;
    const fs = P.frequency / 100, wf = P.warpFreq / 100, cf = P.coastFreq / 100, kf = P.continentFreq / 100;
    const octaves = Math.max(1, Math.round(P.octaves));
    const thr = 1 - P.connect, soft = P.continentSoft;
    let hmax = 0;

    for (let j = 1; j < ny - 1; j++) {
        const y = y0 + j * cell, row = rows[j];
        for (let i = 1; i < nx - 1; i++) {
            const x = x0 + i * cell, k = j * nx + i;

            // Clearance around content, with a wobbly edge so it doesn't trace rectangles.
            let dt = Dtext[k];
            if (jitter > 0 && dt < clear + fadeW + jitter) dt += jitter * fbm(noise, x * 0.03 + 311, y * 0.03 + 97, 2);
            const fade = smoothstep(clear, clear + fadeW, dt);
            if (fade <= 0) continue;

            // Islands: soft union of lobes, sampled through a warped coastline.
            let inv = 1, invN = 1, cwx = 0, cwy = 0, warped = false;
            for (const l of row) {
                if (Math.abs(x - l.cx) > l.rxN) continue;
                if (!warped) {
                    cwx = fbm(noise, x * cf + 17.3, y * cf, 3);
                    cwy = fbm(noise, x * cf, y * cf + 41.7, 3);
                    warped = true;
                }
                const dx = x + cwx * l.wx - l.cx, dy = y + cwy * l.wy - l.cy;
                const q = dx * dx * l.kx + dy * dy * l.ky;
                inv *= 1 - l.peak * Math.exp(-q);
                if (reachOn) invN *= 1 - Math.exp(-q * reachInv);
            }

            // Continent: low-frequency land that bridges islands; covers everything at connect = 1.
            let cont = 0;
            if (P.connect > 0) {
                const c = P.connect >= 1 ? 1 : smoothstep(thr - soft, thr + soft, 0.5 + 0.5 * fbm(noise, x * kf + 913, y * kf + 77, 3));
                cont = c * P.continentHeight;
                if (reachOn) cont *= lerp(1 - invN, 1, reachRelax);
            }
            let land = 1 - inv * (1 - cont);
            if (land < 0.01) continue;
            land = Math.pow(land, P.falloff);

            // Terrain: domain-warped fBm blended with ridged noise, sharing octave samples.
            let wx = x * fs, wy = y * fs;
            if (P.warp > 0) {
                wx += P.warp * fbm(noise, x * wf + 5.2, y * wf + 1.3, 3);
                wy += P.warp * fbm(noise, x * wf + 9.7, y * wf + 2.8, 3);
            }
            let f = 1, a = 1, sum = 0, rsum = 0, norm = 0;
            for (let o = 0; o < octaves; o++) {
                const n = noise(wx * f, wy * f);
                sum += a * n;
                const r = 1 - Math.abs(n);
                rsum += a * r * r;
                norm += a;
                f *= P.lacunarity;
                a *= P.gain;
            }
            const smooth = (sum / norm) * 0.5 + 0.5;
            const terrain = smooth + (rsum / norm - smooth) * P.ridge;

            const h = land * (1 - P.relief + P.relief * terrain) * fade;
            data[k] = h;
            if (h > hmax) hmax = h;
        }
    }

    // Normalise and shape. The outer ring of nodes stays at 0, so every contour closes (off-page).
    if (hmax > 0) {
        const inv = 1 / hmax;
        for (let k = 0; k < data.length; k++) if (data[k] > 0) data[k] = Math.pow(data[k] * inv, P.sharpness);
    }
    return data;
}

/* ---------- marching squares ---------- */

// Cell edges: 0 top, 1 right, 2 bottom, 3 left. Corners: TL(1) TR(2) BR(4) BL(8).
const SEGS: number[][][] = [
    [], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [], [[0, 2]], [[3, 2]],
    [[2, 3]], [[0, 2]], [], [[1, 2]], [[1, 3]], [[0, 1]], [[3, 0]], [],
];

/**
 * Traces every iso-line at each level. Edge adjacency lives in flat typed arrays reused
 * across levels (only touched entries are reset), and rows that can't cross a level are
 * skipped outright, so the sea and text clearings cost almost nothing.
 */
class Tracer {
    private nbA: Int32Array;
    private nbB: Int32Array;
    private seen: Uint8Array;
    private touched: number[] = [];
    private rowMax: Float32Array;
    private g: Grid;
    private data: Float32Array;

    constructor(g: Grid, data: Float32Array) {
        this.g = g;
        this.data = data;
        const n = 2 * g.nx * g.ny;
        this.nbA = new Int32Array(n).fill(-1);
        this.nbB = new Int32Array(n).fill(-1);
        this.seen = new Uint8Array(n);
        this.rowMax = new Float32Array(g.ny);
        for (let j = 0; j < g.ny; j++) {
            let m = 0;
            for (let i = 0, k = j * g.nx; i < g.nx; i++, k++) if (data[k] > m) m = data[k];
            this.rowMax[j] = m;
        }
    }

    private link(e1: number, e2: number) {
        const { nbA, nbB, touched } = this;
        if (nbA[e1] < 0) nbA[e1] = e2; else nbB[e1] = e2;
        if (nbA[e2] < 0) nbA[e2] = e1; else nbB[e2] = e1;
        touched.push(e1, e2);
    }

    private point(id: number, level: number, out: number[]) {
        const { data } = this, { x0, y0, nx, cell } = this.g;
        const base = id >> 1, i = base % nx, j = (base - i) / nx;
        const v1 = data[base];
        if (id & 1) {
            const t = (level - v1) / (data[base + nx] - v1);
            out.push(x0 + i * cell, y0 + (j + t) * cell);
        } else {
            const t = (level - v1) / (data[base + 1] - v1);
            out.push(x0 + (i + t) * cell, y0 + j * cell);
        }
    }

    /** Calls `emit` with each closed loop's flat [x,y,...] points. */
    trace(level: number, emit: (pts: number[]) => void) {
        const { data, rowMax, nbA, nbB, seen } = this, { nx, ny } = this.g;
        const touched = (this.touched = []);
        for (let j = 0; j < ny - 1; j++) {
            if (rowMax[j] < level && rowMax[j + 1] < level) continue;
            for (let i = 0; i < nx - 1; i++) {
                const k = j * nx + i;
                const a = data[k], b = data[k + 1], c = data[k + nx + 1], d = data[k + nx];
                const cs = (a >= level ? 1 : 0) | (b >= level ? 2 : 0) | (c >= level ? 4 : 0) | (d >= level ? 8 : 0);
                if (cs === 0 || cs === 15) continue;
                // Global edge ids: horizontal edge from node k is 2k, vertical is 2k+1.
                const e0 = 2 * k, e1 = 2 * (k + 1) + 1, e2 = 2 * (k + nx), e3 = 2 * k + 1;
                const ids = [e0, e1, e2, e3];
                if (cs === 5 || cs === 10) {
                    const centreHigh = (a + b + c + d) / 4 >= level;
                    if ((cs === 5) === centreHigh) { this.link(e0, e1); this.link(e2, e3); }
                    else { this.link(e3, e0); this.link(e1, e2); }
                } else {
                    const [[s1, s2]] = SEGS[cs];
                    this.link(ids[s1], ids[s2]);
                }
            }
        }

        // Open chains (only possible at the padded border) first, from an endpoint; then loops.
        const walk = (start: number) => {
            const pts: number[] = [];
            let prev = -1, cur = start;
            while (cur >= 0 && !seen[cur]) {
                seen[cur] = 1;
                this.point(cur, level, pts);
                const next = nbA[cur] !== prev && !seen[nbA[cur]] ? nbA[cur] : nbB[cur] >= 0 && !seen[nbB[cur]] ? nbB[cur] : -1;
                prev = cur;
                cur = next;
            }
            if (pts.length >= 6) emit(pts);
        };
        for (const e of touched) if (!seen[e] && nbB[e] < 0) walk(e);
        for (const e of touched) if (!seen[e]) walk(e);

        for (const e of touched) {
            nbA[e] = -1;
            nbB[e] = -1;
            seen[e] = 0;
        }
    }
}

/* ---------- line simplification and smoothing ---------- */

/** Ramer–Douglas–Peucker on a closed loop (iterative). */
function simplify(pts: number[], tol: number): number[] {
    const n = pts.length / 2;
    if (tol <= 0 || n < 4) return pts;
    // Split the loop at its first point and the point farthest from it, simplify both halves.
    let far = 0, fd = -1;
    for (let i = 1; i < n; i++) {
        const d = (pts[2 * i] - pts[0]) ** 2 + (pts[2 * i + 1] - pts[1]) ** 2;
        if (d > fd) { fd = d; far = i; }
    }
    const keep = new Uint8Array(n + 1);
    keep[0] = keep[far] = keep[n] = 1;
    const at = (i: number) => (i === n ? 0 : i);
    const tol2 = tol * tol;
    const stack = [0, far, far, n];
    while (stack.length) {
        const b = stack.pop()!, a = stack.pop()!;
        const ax = pts[2 * at(a)], ay = pts[2 * at(a) + 1], bx = pts[2 * at(b)], by = pts[2 * at(b) + 1];
        const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1e-9;
        let best = -1, bd = tol2;
        for (let i = a + 1; i < b; i++) {
            const px = pts[2 * i] - ax, py = pts[2 * i + 1] - ay;
            const cr = px * dy - py * dx;
            const d = (cr * cr) / len2;
            if (d > bd) { bd = d; best = i; }
        }
        if (best >= 0) {
            keep[best] = 1;
            stack.push(a, best, best, b);
        }
    }
    const out: number[] = [];
    for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[2 * i], pts[2 * i + 1]);
    return out;
}

/** Neighbour averaging on a closed loop: irons out marching-squares stair-steps without adding points. */
function relax(pts: number[], passes: number): number[] {
    let p = pts;
    const n = p.length / 2;
    for (let s = 0; s < passes; s++) {
        const out = new Array<number>(p.length);
        for (let i = 0; i < n; i++) {
            const a = 2 * ((i + n - 1) % n), b = 2 * i, c = 2 * ((i + 1) % n);
            out[b] = 0.25 * p[a] + 0.5 * p[b] + 0.25 * p[c];
            out[b + 1] = 0.25 * p[a + 1] + 0.5 * p[b + 1] + 0.25 * p[c + 1];
        }
        p = out;
    }
    return p;
}

function perimeter(pts: number[]): number {
    let len = 0;
    for (let i = 0; i < pts.length; i += 2) {
        const j = (i + 2) % pts.length;
        len += Math.hypot(pts[j] - pts[i], pts[j + 1] - pts[i + 1]);
    }
    return len;
}

/* ---------- compact path output ---------- */

/**
 * Builds a path string with relative commands and tenth-pixel numbers, dropping every
 * character SVG's grammar allows: "0.5" → ".5", no separator before "-", and none before
 * ".x" when the previous number already has a decimal point.
 */
class PathWriter {
    s = "";
    private cx = 0;
    private cy = 0;
    private prev = ""; // previous number in the current command, "" right after a command letter

    private num(v: number) {
        let t = String(Math.round(v * 10) / 10);
        if (t === "-0") t = "0";
        if (t.startsWith("0.")) t = t.slice(1);
        else if (t.startsWith("-0.")) t = "-" + t.slice(2);
        const sep = this.prev !== "" && t[0] !== "-" && !(t[0] === "." && this.prev.includes("."));
        this.s += sep ? " " + t : t;
        this.prev = t;
    }
    private static q = (v: number) => Math.round(v * 10) / 10;

    move(x: number, y: number) {
        x = PathWriter.q(x);
        y = PathWriter.q(y);
        this.s += "M";
        this.prev = "";
        this.num(x);
        this.num(y);
        this.cx = x;
        this.cy = y;
    }
    /** Relative command; points are rounded absolutely first so rounding never accumulates. */
    rel(cmd: string, xy: number[]) {
        this.s += cmd;
        this.prev = "";
        let ex = this.cx, ey = this.cy;
        for (let i = 0; i < xy.length; i += 2) {
            const x = PathWriter.q(xy[i]), y = PathWriter.q(xy[i + 1]);
            this.num(x - this.cx);
            this.num(y - this.cy);
            ex = x;
            ey = y;
        }
        this.cx = ex;
        this.cy = ey;
    }
    close() {
        this.s += "z";
    }
}

/** A closed loop as a uniform quadratic B-spline: M mid, Q p0 mid, then one T per point. */
function writeSmooth(w: PathWriter, p: number[]) {
    const n = p.length / 2;
    const mx = (i: number) => (p[2 * (i % n)] + p[2 * ((i + 1) % n)]) / 2;
    const my = (i: number) => (p[2 * (i % n) + 1] + p[2 * ((i + 1) % n) + 1]) / 2;
    w.move(mx(n - 1), my(n - 1));
    w.rel("q", [p[0], p[1], mx(0), my(0)]);
    for (let i = 1; i < n; i++) w.rel("t", [mx(i), my(i)]);
    w.close();
}

function writeLines(w: PathWriter, p: number[]) {
    w.move(p[0], p[1]);
    const rest: number[] = [];
    for (let i = 2; i < p.length; i += 2) rest.push(p[i], p[i + 1]);
    w.rel("l", rest);
    w.close();
}

/* ---------- entry point ---------- */

/** Height of the horizontal bands output is split into, so the browser can skip off-screen ones. */
const BAND = 1024;

export function buildTopo({ W, H, vh, text, rules, params: P, wantField }: TopoInput): TopoOutput {
    const t0 = performance.now();
    const cell = Math.max(1, P.cell);
    const pad = 2 * cell; // one ring of zero nodes off-page so edge-clipped contours still close out of sight
    const g: Grid = { x0: -pad, y0: -pad, nx: Math.ceil((W + 2 * pad) / cell) + 1, ny: Math.ceil((H + 2 * pad) / cell) + 1, cell };
    const s = screenScale(W);

    const Dtext = closeGaps(g, distanceField(g, P.avoidRules ? [text, rules] : [text]), P.textMerge * s);
    const mode = P.placement === 1 ? "margins" : P.placement === 2 ? "whitespace" : W < P.autoBelow ? "whitespace" : "margins";
    const islands = P.maxIslands <= 0 ? [] : mode === "margins" ? placeMargins(P.avoidRules ? concat(text, rules) : text, W, H, P, s) : placeWhitespace(g, Dtext, W, H, vh, P, s);
    const data = heightfield(g, Dtext, islands, P, s);

    const nBands = Math.max(1, Math.ceil(H / BAND));
    const writers = Array.from({ length: nBands }, () => ({ minor: new PathWriter(), index: new PathWriter(), y1: 0 }));
    const step = Math.max(0.005, P.interval);
    const every = Math.max(1, Math.round(P.indexEvery));
    const smooth = Math.round(P.smoothing);
    const tracer = new Tracer(g, data);
    let points = 0;

    for (let k = 0, level = P.seaLevel; level < 1 && k < 200; k++, level = P.seaLevel + k * step) {
        tracer.trace(level, (raw) => {
            const pts = simplify(smooth > 0 ? relax(raw, smooth) : raw, P.simplify);
            if (pts.length < 6 || perimeter(pts) < P.minLoop) return;
            let minY = Infinity, maxY = -Infinity;
            for (let i = 1; i < pts.length; i += 2) {
                if (pts[i] < minY) minY = pts[i];
                if (pts[i] > maxY) maxY = pts[i];
            }
            const band = writers[Math.min(nBands - 1, Math.max(0, Math.floor(minY / BAND)))];
            band.y1 = Math.max(band.y1, maxY);
            const w = k % every === 0 ? band.index : band.minor;
            if (smooth > 0) writeSmooth(w, pts);
            else writeLines(w, pts);
            points += pts.length / 2;
        });
    }
    const bands = writers.map((w, i) => ({ y: i * BAND, y1: Math.ceil(w.y1), minor: w.minor.s, index: w.index.s })).filter((b) => b.minor || b.index);
    let field: TopoField | undefined;
    if (wantField) {
        const bytes = new Uint8Array(data.length);
        for (let k = 0; k < data.length; k++) bytes[k] = data[k] > 0 ? Math.min(255, Math.round(data[k] * 255)) : 0;
        field = { x0: g.x0, y0: g.y0, nx: g.nx, ny: g.ny, cell: g.cell, data: bytes };
    }
    return { W, H, bands, islands, mode, points, ms: Math.round(performance.now() - t0), field };
}

function concat(a: Float32Array, b: Float32Array): Float32Array {
    const out = new Float32Array(a.length + b.length);
    out.set(a);
    out.set(b, a.length);
    return out;
}
