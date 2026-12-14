import { useCallback, useEffect, useRef, useState } from "react";
import { generateIsland, hash, mulberry32, type IslandPaths } from "../topo/generate";
import { LAYOUT_KEYS, terrainKey, useTopoParams, type ParamKey, type TopoParams } from "../topo/params";

/** Everything a reader looks at is an obstacle; islands never overlap one. */
const OBSTACLES = "h1, h2, h3, p, li, a, button, img, nav, figure, span.font-mono";

type Box = { x: number; y: number; w: number; h: number };
type Placed = Box & { id: number; side: "L" | "R" };

const hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function computeLayout(root: HTMLElement, P: TopoParams): Placed[] {
    const W = root.offsetWidth, H = root.offsetHeight;
    if (!W || !H) return [];
    const rr = root.getBoundingClientRect();
    const k = rr.width / W || 1;

    const pad = P.contentPad;
    const obs: Box[] = [];
    // The sticky header moves with scroll, so reserve its unscrolled band at the top of the page instead.
    const header = root.querySelector("header");
    if (header) obs.push({ x: -1e4, y: -1e4, w: 2e4, h: 1e4 + header.offsetHeight + pad });
    root.querySelectorAll(OBSTACLES).forEach((el) => {
        if (el.closest("header, [data-isles], [data-modal]")) return;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        obs.push({
            x: (r.left - rr.left) / k - pad,
            y: (r.top - rr.top) / k - pad,
            w: r.width / k + 2 * pad,
            h: r.height / k + 2 * pad,
        });
    });

    // Wider screens have roomier margins, so pack islands more densely there.
    const t = Math.min(1, Math.max(0, (W - P.narrowAt) / Math.max(1, P.wideAt - P.narrowAt)));
    const gapSame = lerp(P.gapSameNarrow, P.gapSameWide, t);
    const gapAny = lerp(P.gapAnyNarrow, P.gapAnyWide, t);
    const scale = W < 760 ? 0.6 : W < 1100 ? 0.8 : 1;
    const band = Math.max(W * P.band, 260); // an island's centre stays in the outer band on its side
    const g = P.islandGap;

    const placed: Placed[] = [];
    const free = (b: Box) =>
        !obs.some((o) => hit(b, o)) &&
        !placed.some((p) => hit(b, { x: p.x - g, y: p.y - g, w: p.w + 2 * g, h: p.h + 2 * g }));

    const lastY = { L: -1e9, R: -1e9 };
    let side: "L" | "R" = "R", y0 = 0;
    const sMin = Math.min(P.sizeMin, P.sizeMax), sMax = Math.max(P.sizeMin, P.sizeMax);

    for (let id = 0; id < P.maxIslands * 3 && placed.length < P.maxIslands; id++) {
        const rng = mulberry32(hash(P.seed, id + 1));
        const base = lerp(sMin, sMax, Math.pow(rng(), 1.3)) * scale;
        const ar = Math.exp((rng() * 2 - 1) * Math.log(Math.max(1, P.aspect)));
        let found: Placed | null = null;

        // Try the drawn size, then shrink it to squeeze into tighter gaps.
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
    return placed;
}

type Shape = IslandPaths & { key: string; w: number; h: number };

/** Procedurally generated topographic islands scattered in the page margins, laid out around the content. */
const TopoIslands: React.FC<{ rootRef: React.RefObject<HTMLElement | null> }> = ({ rootRef }) => {
    const P = useTopoParams();
    const [placed, setPlaced] = useState<Placed[]>([]);
    const [, setVersion] = useState(0);
    const sig = useRef("");
    const last = useRef({ w: 0, h: 0 });
    const shapes = useRef(new Map<number, Shape>()); // last generated shape per island id
    const paramsRef = useRef(P);
    paramsRef.current = P;

    const layoutSig = (Object.keys(P) as ParamKey[]).filter((k) => LAYOUT_KEYS.has(k) || k === "seed").map((k) => P[k]).join(",");

    const layout = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;
        last.current = { w: root.offsetWidth, h: root.offsetHeight };
        const next = computeLayout(root, paramsRef.current);
        const s = next.map((p) => `${p.id}:${p.x},${p.y},${p.w},${p.h}`).join("|");
        if (s !== sig.current) {
            sig.current = s;
            setPlaced(next);
        }
    }, [rootRef]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        layout();
        // Re-run as fonts and images settle and the page reflows.
        const timers = [60, 900, 2500].map((ms) => window.setTimeout(layout, ms));
        let raf = 0;
        document.fonts?.ready.then(layout).catch(() => { });
        const ro = new ResizeObserver(() => {
            if (Math.abs(root.offsetWidth - last.current.w) > 2 || Math.abs(root.offsetHeight - last.current.h) > 40) {
                cancelAnimationFrame(raf);
                raf = requestAnimationFrame(layout);
            }
        });
        ro.observe(root);
        window.addEventListener("load", layout);
        return () => {
            timers.forEach(clearTimeout);
            cancelAnimationFrame(raf);
            ro.disconnect();
            window.removeEventListener("load", layout);
        };
    }, [layout, rootRef, layoutSig]);

    // Generate terrain off the critical path, a few islands per frame. Old shapes stay up until replaced.
    const tKey = terrainKey(P);
    useEffect(() => {
        const params = paramsRef.current;
        const todo = placed.filter((p) => shapes.current.get(p.id)?.key !== `${tKey}|${p.w}x${p.h}`);
        if (!todo.length) return;
        let raf = 0;
        const step = () => {
            const t0 = performance.now();
            while (todo.length && performance.now() - t0 < 10) {
                const p = todo.shift()!;
                shapes.current.set(p.id, { ...generateIsland(p.w, p.h, p.id, params), key: `${tKey}|${p.w}x${p.h}`, w: p.w, h: p.h });
            }
            setVersion((v) => v + 1);
            if (todo.length) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [placed, tKey]);

    return (
        <div data-isles="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]">
            {placed.map((p) => {
                const s = shapes.current.get(p.id);
                if (!s) return null;
                return (
                    <svg
                        key={p.id}
                        className="absolute block overflow-visible"
                        style={{ left: p.x, top: p.y, width: p.w, height: p.h, opacity: `calc(var(--topo-opacity) * ${P.opacity})` }}
                        viewBox={`0 0 ${s.w} ${s.h}`}
                        preserveAspectRatio="none"
                        fill="none"
                        stroke="var(--color-ink)"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    >
                        <path d={s.minor} strokeWidth={P.strokeWidth} />
                        <path d={s.index} strokeWidth={P.indexWidth} />
                    </svg>
                );
            })}
        </div>
    );
};

export default TopoIslands;
