import type { FxDriver, FxDriverFactory, FxMask, FxViewport } from "./types";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- wave: sweeps down the page into the effect, and later back out ---------- */

export type WaveSettings = {
    /** 0 only when played, 1 once after load, 2 repeatedly. */
    repeat: 0 | 1 | 2;
    /** Seconds after load before the first run. */
    delay: number;
    /** Seconds for a sweep to travel one screen height (both the sweep in and the sweep out). */
    sweep: number;
    /** Seconds each point stays fully transformed. Shorter than `sweep` makes a band. */
    stay: number;
    /** Seconds each point stays normal between runs, when repeating. */
    rest: number;
    /** Height of the soft edge of each sweep (px). */
    edge: number;
};

/**
 * Two fronts move down the page from its top at the same speed, `stay` seconds apart: the first
 * turns each point into the effect, the second turns it back. They're anchored to the page, so
 * scrolling moves past them like any other content. Repeats start every stay + rest seconds, so
 * every point spends `stay` as the effect and `rest` as normal; runs may overlap on the page.
 */
export const waveDriver: FxDriverFactory<WaveSettings> = (S, wake) => {
    let t0 = -2; // -2 idle, -1 starting on the next frame, else the first run's start time
    let timer = 0, v = 0;
    const auto = S.repeat > 0 && !reducedMotion();
    const repeat = auto && S.repeat === 2;
    const sweep = Math.max(0.2, S.sweep) * 1000, stay = Math.max(0, S.stay) * 1000, rest = Math.max(0, S.rest) * 1000;
    const E = Math.max(1, S.edge);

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
            if (t0 === -1) {
                t0 = now;
                // Speed is fixed per start, so mobile toolbars resizing the screen don't make it jump.
                v = (view.h + E) / sweep; // px per ms
            }
            const length = (view.pageH + E) / v + stay; // the second front has left the page
            // Keep runs far enough apart that their bands never touch.
            const period = repeat ? Math.max(stay + rest, stay + (2 * E) / v) : Infinity;

            // Local times of runs still on the page, newest first.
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
                // Nothing on the page until the next run starts: sleep until then.
                clearTimeout(timer);
                timer = window.setTimeout(wake, Math.max(0, t0 + (k + 1) * period - now));
                return null;
            }

            const fronts = runs.map((tau) => [v * tau, v * (tau - stay)]); // [in, out] front positions
            let y0 = Infinity, y1 = -Infinity;
            for (const [a, b] of fronts) {
                y0 = Math.min(y0, b - E);
                y1 = Math.max(y1, a);
            }
            return {
                amount(_x, y) {
                    let m = 0;
                    for (const [a, b] of fronts) m = Math.max(m, smooth(clamp01((a - y) / E)) - smooth(clamp01((b - y) / E)));
                    return m;
                },
                bounds: { x0: 0, y0: Math.max(0, y0), x1: view.pageW, y1: Math.min(view.pageH, y1) },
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
};

export const hoverDriver: FxDriverFactory<HoverSettings> = (S, wake) => {
    let x = -1e4, y = -1e4, tx = x, ty = y; // eased position and target, in client px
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
        frame(now: number, view: FxViewport): FxMask | null {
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
            // The pointer is on the screen, so the spot follows it as the page scrolls underneath.
            const R = Math.max(10, S.radius), r0 = R * 0.6, lv = level, cx = x + view.left, cy = y + view.top;
            return {
                amount(px, py) {
                    const d = Math.hypot(px - cx, py - cy);
                    return d >= R ? 0 : lv * (d <= r0 ? 1 : smooth((R - d) / (R - r0)));
                },
                bounds: { x0: cx - R, y0: cy - R, x1: cx + R, y1: cy + R },
            };
        },
        dispose() {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerout", out);
        },
    };
};

/** Smoothstep, so the spot's edge has no visible rim. */
const smooth = (t: number) => t * t * (3 - 2 * t);

/* ---------- flip: one driver's mask inverts another's ---------- */

/**
 * Where `flip` shows, `base` is reversed: normal becomes the effect and the effect becomes normal.
 * Partial amounts blend (a + f·(1 − 2a)), so over a transition of `base` — amount ½ — flipping
 * changes nothing, and everything stays continuous as either moves.
 */
export function flipDriver(base: FxDriver, flip: FxDriver): FxDriver {
    return {
        start() {
            base.start();
            flip.start();
        },
        play() {
            base.play();
        },
        frame(now: number, view: FxViewport): FxMask | null {
            // Both advance every frame, so each keeps its own timing.
            const a = base.frame(now, view), f = flip.frame(now, view);
            if (!a || !f) return a ?? f; // only one active: flipping nothing is just the flip itself
            const ab = a.bounds, fb = f.bounds;
            return {
                amount(x, y) {
                    const m = a.amount(x, y), k = f.amount(x, y);
                    return m + k * (1 - 2 * m);
                },
                bounds: { x0: Math.min(ab.x0, fb.x0), y0: Math.min(ab.y0, fb.y0), x1: Math.max(ab.x1, fb.x1), y1: Math.max(ab.y1, fb.y1) },
            };
        },
        dispose() {
            base.dispose();
            flip.dispose();
        },
    };
}
