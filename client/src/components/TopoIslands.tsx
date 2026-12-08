import { useCallback, useEffect, useRef, useState } from "react";

/** Contour-line drawings and their natural sizes (px at desktop scale). */
const ISLES = [
    { src: "/topo/isle-01.png", w: 427, h: 526 },
    { src: "/topo/isle-02.png", w: 422, h: 304 },
    { src: "/topo/isle-03.png", w: 408, h: 360 },
    { src: "/topo/isle-04.png", w: 252, h: 184 },
    { src: "/topo/isle-05.png", w: 348, h: 304 },
    { src: "/topo/isle-06.png", w: 156, h: 130 },
    { src: "/topo/isle-07.png", w: 428, h: 393 },
    { src: "/topo/isle-08.png", w: 324, h: 326 },
    { src: "/topo/isle-09.png", w: 160, h: 198 },
    { src: "/topo/isle-10.png", w: 406, h: 277 },
];

/** Everything a reader looks at is an obstacle; islands never overlap one. */
const OBSTACLES = "h1, h2, h3, p, li, a, button, img, nav, figure, span.font-mono";

type Box = { x: number; y: number; w: number; h: number };
type Placed = Box & { src: string; side: "L" | "R" };

const hit = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function computeLayout(root: HTMLElement): Placed[] {
    const W = root.offsetWidth, H = root.offsetHeight;
    if (!W || !H) return [];
    const rr = root.getBoundingClientRect();
    const k = rr.width / W || 1;

    const pad = 32;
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

    const scale = W < 760 ? 0.6 : W < 1100 ? 0.8 : 1;
    const band = Math.max(W * 0.3, 260); // an island's centre stays in the outer 30% on its side
    const gapSame = 640, gapAny = 300; // sparse: wide spacing per side and overall
    const placed: Placed[] = [];
    const free = (b: Box) =>
        !obs.some((o) => hit(b, o)) &&
        !placed.some((p) => hit(b, { x: p.x - 60, y: p.y - 60, w: p.w + 120, h: p.h + 120 }));

    const lastY = { L: -1e9, R: -1e9 };
    let side: "L" | "R" = "R", idx = 0, y0 = 0, guard = 0;
    while (guard++ < 40) {
        const def = ISLES[idx % ISLES.length];
        const w = Math.round(def.w * scale), h = Math.round(def.h * scale);
        let found: Placed | null = null;
        const order: ("L" | "R")[] = [side, side === "L" ? "R" : "L"];
        for (const sd of order) {
            const minY = Math.max(y0, lastY[sd] + gapSame);
            for (let y = minY; y < H - h * 0.55 && !found; y += 16) {
                const xs: number[] = [];
                if (sd === "L") for (let x = -Math.round(w * 0.5); x + w * 0.5 <= band; x += 12) xs.push(x);
                else for (let x = W - Math.round(w * 0.5); x + w * 0.5 >= W - band; x -= 12) xs.push(x);
                for (const x of xs) {
                    const b = { x, y, w, h };
                    if (free(b)) { found = { ...b, side: sd, src: def.src }; break; }
                }
            }
            if (found) break;
        }
        if (!found) {
            idx++;
            if (idx > ISLES.length * 2) break;
            continue;
        }
        placed.push(found);
        lastY[found.side] = found.y + found.h;
        y0 = found.y + gapAny;
        side = found.side === "L" ? "R" : "L";
        idx++;
    }
    return placed;
}

/** Topographic contour drawings scattered in the page margins, laid out around the content. */
const TopoIslands: React.FC<{ rootRef: React.RefObject<HTMLElement | null> }> = ({ rootRef }) => {
    const [placed, setPlaced] = useState<Placed[]>([]);
    const sig = useRef("");
    const last = useRef({ w: 0, h: 0 });

    const layout = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;
        last.current = { w: root.offsetWidth, h: root.offsetHeight };
        const next = computeLayout(root);
        const s = next.map((p) => `${p.x},${p.y},${p.w}`).join("|");
        if (s !== sig.current) {
            sig.current = s;
            setPlaced(next);
        }
    }, [rootRef]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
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
    }, [layout, rootRef]);

    return (
        <div data-isles="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]">
            {placed.map((p) => (
                <img
                    key={`${p.src}-${p.x}-${p.y}`}
                    src={p.src}
                    alt=""
                    className="absolute block"
                    style={{
                        left: p.x,
                        top: p.y,
                        width: p.w,
                        height: p.h,
                        opacity: "var(--topo-opacity)",
                        filter: "var(--topo-filter)",
                    }}
                />
            ))}
        </div>
    );
};

export default TopoIslands;
