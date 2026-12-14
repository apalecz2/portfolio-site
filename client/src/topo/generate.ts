import type { TopoParams } from "./params";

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

export function getNoise(seed: number): Noise2 {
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

function fbm(noise: Noise2, x: number, y: number, octaves: number, lac = 2, gain = 0.5): number {
    let f = 1, a = 1, sum = 0, norm = 0;
    for (let o = 0; o < octaves; o++) {
        sum += a * noise(x * f, y * f);
        norm += a;
        f *= lac;
        a *= gain;
    }
    return sum / norm;
}

const smoothstep = (e0: number, e1: number, x: number) => {
    if (e1 <= e0) return x >= e0 ? 1 : 0;
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
};

/* ---------- heightfield ---------- */

type Field = { data: Float32Array; nx: number; ny: number; cell: number };

function heightfield(w: number, h: number, islandSeed: number, P: TopoParams): Field {
    const noise = getNoise(P.seed);
    const rng = mulberry32(hash(P.seed, islandSeed));
    const cell = Math.max(1, P.cell);
    const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1;
    const data = new Float32Array(nx * ny);

    // Each island samples its own far-away patch of the shared noise plane.
    const ox = rng() * 4000 - 2000, oy = rng() * 4000 - 2000;

    // Silhouette: a soft union of a few Gaussian lobes, so islands can be lumpy, forked or elongated.
    const lo = Math.round(Math.min(P.lobesMin, P.lobesMax)), hi = Math.round(Math.max(P.lobesMin, P.lobesMax));
    const nLobes = lo + Math.floor(rng() * (hi - lo + 1));
    const lobes: { cx: number; cy: number; inv2s2: number; peak: number }[] = [];
    for (let i = 0; i < nLobes; i++) {
        const spread = i === 0 ? P.lobeSpread * 0.35 : P.lobeSpread;
        const s = P.lobeSize * (i === 0 ? 1 : 0.55 + 0.45 * rng());
        lobes.push({
            cx: 0.5 + (rng() - 0.5) * 2 * spread,
            cy: 0.5 + (rng() - 0.5) * 2 * spread,
            inv2s2: 1 / (2 * s * s),
            peak: i === 0 ? 1 : 0.55 + 0.45 * rng(),
        });
    }
    const elevation = P.elevationMin + (1 - P.elevationMin) * rng();

    const fs = P.frequency / 100, wf = P.warpFreq / 100, cf = P.coastFreq / 100;
    const octaves = Math.max(1, Math.round(P.octaves));
    let hmax = 0;

    for (let j = 0; j < ny; j++) {
        const py = j * cell, v = Math.min(1, py / h);
        for (let i = 0; i < nx; i++) {
            const px = i * cell, u = Math.min(1, px / w);

            // Warp the silhouette lookup so the coastline frays instead of tracing a blob.
            const cu = u + P.coastWarp * fbm(noise, px * cf + ox + 17.3, py * cf + oy, 3);
            const cv = v + P.coastWarp * fbm(noise, px * cf + ox, py * cf + oy + 41.7, 3);
            let inv = 1;
            for (const l of lobes) {
                const du = cu - l.cx, dv = cv - l.cy;
                inv *= 1 - l.peak * Math.exp(-(du * du + dv * dv) * l.inv2s2);
            }
            const mask = Math.pow(1 - inv, P.falloff);

            // Domain-warped fBm + ridged noise, sharing the same octave samples.
            let wx = px * fs + ox, wy = py * fs + oy;
            if (P.warp > 0) {
                wx += P.warp * fbm(noise, px * wf + ox + 5.2, py * wf + oy + 1.3, 3);
                wy += P.warp * fbm(noise, px * wf + ox + 9.7, py * wf + oy + 2.8, 3);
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
            const ridged = rsum / norm;
            const terrain = smooth + (ridged - smooth) * P.ridge;

            const fade = smoothstep(0, P.edgeFade, Math.min(u, 1 - u)) * smoothstep(0, P.edgeFade, Math.min(v, 1 - v));
            const height = mask * (1 - P.relief + P.relief * terrain) * fade;
            data[j * nx + i] = height;
            if (height > hmax) hmax = height;
        }
    }

    // Normalise, shape, and pin the border to sea level so every contour closes.
    const k = hmax > 0 ? 1 / hmax : 0;
    for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
            const idx = j * nx + i;
            data[idx] = i === 0 || j === 0 || i === nx - 1 || j === ny - 1 ? 0 : Math.pow(data[idx] * k, P.sharpness) * elevation;
        }
    }
    return { data, nx, ny, cell };
}

/* ---------- marching squares ---------- */

// Cell edges: 0 top, 1 right, 2 bottom, 3 left. Corners: a=TL(1) b=TR(2) c=BR(4) d=BL(8).
const SEGS: number[][][] = [
    [], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [], [[0, 2]], [[3, 2]],
    [[2, 3]], [[0, 2]], [], [[1, 2]], [[1, 3]], [[0, 1]], [[3, 0]], [],
];

function contour(field: Field, level: number): number[][] {
    const { data, nx, ny, cell } = field;
    const adj = new Map<number, number[]>();
    const link = (e1: number, e2: number) => {
        const a = adj.get(e1);
        if (a) a.push(e2); else adj.set(e1, [e2]);
        const b = adj.get(e2);
        if (b) b.push(e1); else adj.set(e2, [e1]);
    };

    for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
            const a = data[j * nx + i], b = data[j * nx + i + 1];
            const c = data[(j + 1) * nx + i + 1], d = data[(j + 1) * nx + i];
            const cs = (a >= level ? 1 : 0) | (b >= level ? 2 : 0) | (c >= level ? 4 : 0) | (d >= level ? 8 : 0);
            if (cs === 0 || cs === 15) continue;
            // Global edge ids: horizontal edge from (i,j) is 2*(j*nx+i), vertical is that +1.
            const ids = [2 * (j * nx + i), 2 * (j * nx + i + 1) + 1, 2 * ((j + 1) * nx + i), 2 * (j * nx + i) + 1];
            let segs = SEGS[cs];
            if (cs === 5 || cs === 10) {
                const centreHigh = (a + b + c + d) / 4 >= level;
                // Isolate the low corners when the centre is high, the high corners when it is low.
                segs = (cs === 5) === centreHigh ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
            }
            for (const [e1, e2] of segs) link(ids[e1], ids[e2]);
        }
    }

    const point = (id: number): number[] => {
        const base = id >> 1, i = base % nx, j = (base - i) / nx;
        const v1 = data[base];
        if (id & 1) {
            const v2 = data[base + nx];
            const t = (level - v1) / (v2 - v1);
            return [i * cell, (j + t) * cell];
        }
        const v2 = data[base + 1];
        const t = (level - v1) / (v2 - v1);
        return [(i + t) * cell, j * cell];
    };

    const loops: number[][] = [];
    const seen = new Set<number>();
    for (const start of adj.keys()) {
        if (seen.has(start)) continue;
        const pts: number[] = [];
        let prev = -1, cur = start;
        while (cur !== -1 && !seen.has(cur)) {
            seen.add(cur);
            const [x, y] = point(cur);
            pts.push(x, y);
            const nb = adj.get(cur)!;
            const next = nb[0] !== prev && !seen.has(nb[0]) ? nb[0] : nb[1] !== undefined && !seen.has(nb[1]) ? nb[1] : -1;
            prev = cur;
            cur = next;
        }
        if (pts.length >= 6) loops.push(pts);
    }
    return loops;
}

function chaikin(pts: number[], passes: number): number[] {
    let p = pts;
    for (let s = 0; s < passes; s++) {
        const n = p.length / 2, out: number[] = [];
        for (let i = 0; i < n; i++) {
            const x0 = p[2 * i], y0 = p[2 * i + 1];
            const x1 = p[(2 * i + 2) % p.length], y1 = p[(2 * i + 3) % p.length];
            out.push(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1, 0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1);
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

const toPath = (pts: number[]) => {
    let d = `M${pts[0].toFixed(1)} ${pts[1].toFixed(1)}`;
    for (let i = 2; i < pts.length; i += 2) d += `L${pts[i].toFixed(1)} ${pts[i + 1].toFixed(1)}`;
    return d + "Z";
};

export type IslandPaths = { minor: string; index: string };

/** Build one island's contour lines as two SVG path strings (regular and index contours). */
export function generateIsland(w: number, h: number, islandSeed: number, P: TopoParams): IslandPaths {
    const field = heightfield(w, h, islandSeed, P);
    let minor = "", index = "";
    const step = Math.max(0.005, P.interval);
    const every = Math.max(1, Math.round(P.indexEvery));
    for (let k = 0, level = P.seaLevel; level < 1 && k < 200; k++, level = P.seaLevel + k * step) {
        for (const loop of contour(field, level)) {
            const pts = chaikin(loop, Math.round(P.smoothing));
            if (perimeter(pts) < P.minLoop) continue;
            if (k % every === 0) index += toPath(pts);
            else minor += toPath(pts);
        }
    }
    return { minor, index };
}
