import type { FxDriverFactory, FxMask, FxViewport } from "./types";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Noise in [-0.5, 0.5) per point and time step, so jagged clip edges flicker with the shimmer. */
function jitter(i: number, tick: number): number {
    let h = (Math.imul(i, 374761393) + Math.imul(tick, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5;
}

/** Time step for flicker: `perSecond` changes a second; 0 holds still. */
const flickerTick = (now: number, perSecond: number) => (perSecond > 0 ? Math.floor((now * perSecond) / 1000) : 0);

/** clip-path keeping everything except the polygons in `holes` (each x,y pairs, px). */
function holeClip(holes: number[][]): string {
    // Each hole is reached from the corner and left the same way, so the connectors enclose nothing.
    let out = "polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0";
    for (const hole of holes) {
        for (let i = 0; i < hole.length; i += 2) out += `, ${hole[i].toFixed(1)}px ${hole[i + 1].toFixed(1)}px`;
        out += `, ${hole[0].toFixed(1)}px ${hole[1].toFixed(1)}px, 0 0`;
    }
    return out + ")";
}
const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- wave: sweeps down the screen into the effect, and later back out ---------- */

export type WaveSettings = {
    /** 0 only when played, 1 once after load, 2 repeatedly. */
    repeat: 0 | 1 | 2;
    /** Seconds after load before the first run. */
    delay: number;
    /** Seconds for a sweep to cross the screen (both the sweep in and the sweep out). */
    sweep: number;
    /** Seconds each point stays fully transformed. Shorter than `sweep` makes a band. */
    stay: number;
    /** Seconds each point stays normal between runs, when repeating. */
    rest: number;
    /** Height of the soft edge of each sweep (px). */
    edge: number;
    /** Flicker changes per second at the edges; 0 holds still. */
    flicker: number;
};

/**
 * Two fronts move down the screen at the same speed, `stay` seconds apart: the first turns each
 * point into the effect, the second turns it back. Repeats start every stay + rest seconds, so
 * every point spends `stay` as the effect and `rest` as normal; runs may overlap on screen.
 */
export const waveDriver: FxDriverFactory<WaveSettings> = (S, wake) => {
    let t0 = -2; // -2 idle, -1 starting on the next frame, else the first run's start time
    let timer = 0;
    const auto = S.repeat > 0 && !reducedMotion();
    const repeat = auto && S.repeat === 2;
    const sweep = Math.max(0.2, S.sweep) * 1000, stay = Math.max(0, S.stay) * 1000, rest = Math.max(0, S.rest) * 1000;

    function run() {
        clearTimeout(timer);
        t0 = -1;
        wake();
    }

    return {
        start() {
            if (auto) timer = window.setTimeout(run, S.delay * 1000);
        },
        play: run,
        frame(now: number, view: FxViewport): FxMask | null {
            if (t0 === -2) return null;
            if (t0 === -1) t0 = now;
            const E = Math.max(1, S.edge), v = (view.h + E) / sweep; // px per ms
            const length = sweep + stay; // the second front has left the screen
            // Keep runs far enough apart that their bands never touch.
            const period = repeat ? Math.max(stay + rest, stay + (2 * E) / v) : Infinity;

            // Local times of runs still on screen, newest first.
            const t = now - t0, k = repeat ? Math.floor(t / period) : 0;
            const runs: number[] = [];
            for (let j = k; j >= 0; j--) {
                const tau = t - (j ? j * period : 0); // (0 × Infinity is NaN)
                if (tau >= length) break;
                if (tau >= 0) runs.push(tau);
            }
            if (!runs.length) {
                if (!repeat) {
                    t0 = -2;
                    return null;
                }
                // Nothing on screen until the next run starts: sleep until then.
                clearTimeout(timer);
                timer = window.setTimeout(wake, Math.max(0, t0 + (k + 1) * period - now));
                return null;
            }

            const fronts = runs.map((tau) => [v * tau, v * (tau - stay)]); // [in, out] front positions
            let y0 = Infinity, y1 = -Infinity;
            for (const [a, b] of fronts) {
                y0 = Math.min(y0, b);
                y1 = Math.max(y1, a);
            }
            const tick = flickerTick(now, S.flicker);
            return {
                amount(_x, y) {
                    let m = 0;
                    for (const [a, b] of fronts) m = Math.max(m, clamp01((a - y) / E) - clamp01((b - y) / E));
                    return m;
                },
                bounds: { x0: 0, y0: Math.max(0, y0), x1: view.w, y1: Math.min(view.h, y1) },
                // Hide the lines where the effect has taken over (amount > ½), along jagged, flickering cuts.
                clip(ox, oy) {
                    const amp = Math.min(E * 0.3, 40), seg = 24, n = Math.ceil(view.w / seg) + 1;
                    const holes: number[][] = [];
                    fronts.forEach(([a, b], r) => {
                        const top = Math.max(-E, b - E / 2), bottom = Math.min(view.h + E, a - E / 2);
                        if (bottom <= top) return;
                        const hole: number[] = [];
                        for (let i = 0; i <= n; i++) hole.push(ox + i * seg, oy + top + amp * jitter(i + r * 9001, tick));
                        for (let i = n; i >= 0; i--) hole.push(ox + i * seg, oy + bottom + amp * jitter(i + 5000 + r * 9001, tick));
                        holes.push(hole);
                    });
                    return holes.length ? holeClip(holes) : "";
                },
            };
        },
        dispose() {
            clearTimeout(timer);
        },
    };
};

/* ---------- hover: a spotlight that follows the pointer ---------- */

export type HoverSettings = {
    /** Radius of the spotlight (px); the outer 40% is the transition. */
    radius: number;
    /** Flicker changes per second at the edge; 0 holds still. */
    flicker: number;
};

export const hoverDriver: FxDriverFactory<HoverSettings> = (S, wake) => {
    let x = -1e4, y = -1e4, tx = x, ty = y; // eased position and target
    let level = 0, inside = false, last = 0;

    const move = (e: PointerEvent) => {
        tx = e.clientX;
        ty = e.clientY;
        if (!inside) {
            inside = true;
            if (level === 0) [x, y] = [tx, ty];
        }
        wake();
    };
    const leave = () => {
        inside = false;
        wake();
    };
    const out = (e: PointerEvent) => {
        if (!e.relatedTarget || e.pointerType === "touch") leave(); // left the window, or a finger lifted
    };
    const active = !reducedMotion();
    if (active) {
        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("pointerout", out, { passive: true });
    }

    return {
        start() {},
        play() {},
        frame(now: number): FxMask | null {
            const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
            last = now;
            level = clamp01(level + (inside ? dt * 4 : -dt * 2.5));
            const k = 1 - Math.exp(-dt * 14);
            x += (tx - x) * k;
            y += (ty - y) * k;
            if (level === 0 && !inside) {
                last = 0;
                return null;
            }
            const R = Math.max(10, S.radius), r0 = R * 0.6, lv = level, cx = x, cy = y;
            return {
                amount(px, py) {
                    const d = Math.hypot(px - cx, py - cy);
                    return d >= R ? 0 : lv * (d <= r0 ? 1 : (R - d) / (R - r0));
                },
                bounds: { x0: cx - R, y0: cy - R, x1: cx + R, y1: cy + R },
                clip(ox, oy) {
                    if (lv < 0.5) return "";
                    const tick = flickerTick(now, S.flicker), rc = (r0 + R) / 2, amp = (R - r0) * 0.6, n = 40;
                    const hole: number[] = [];
                    for (let i = 0; i < n; i++) {
                        const t = (i / n) * Math.PI * 2, r = rc + amp * jitter(i, tick);
                        hole.push(cx + ox + r * Math.cos(t), cy + oy + r * Math.sin(t));
                    }
                    return holeClip([hole]);
                },
            };
        },
        dispose() {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerout", out);
        },
    };
};
