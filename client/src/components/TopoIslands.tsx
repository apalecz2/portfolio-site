import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { measureObstacles, type Obstacles } from "../topo/measure";
import { FX_KEYS, STYLE_KEYS, TUNER_ENABLED, useTopoParams, type ParamKey, type TopoParams } from "../topo/params";
import type { TopoInput, TopoOutput } from "../topo/terrain";
import TopoFx from "../topo/fx/TopoFx";
import { fxFromParams } from "../topo/fx/fromParams";
import type { FxSource } from "../topo/fx";

const quadSig = (q: Float32Array) => {
    let h = q.length;
    for (let i = 0; i < q.length; i++) h = (h * 31 + Math.round(q[i])) | 0;
    return h;
};
const shapeSig = (p: TopoParams) =>
    (Object.keys(p) as ParamKey[]).filter((k) => !STYLE_KEYS.has(k)).map((k) => p[k]).join(",");
const fxSig = (p: TopoParams) => FX_KEYS.map((k) => p[k]).join(",");

/*
 * Last result, keyed by everything that determines it (page size, content layout, parameters).
 * A returning visitor with the same layout gets the drawing instantly with no computation.
 */
const CACHE_KEY = "topo-cache-v1";
const CACHE_MAX = 1_500_000; // characters; fully connected desktop pages skip caching

function readCache(key: string): TopoOutput | null {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const c = JSON.parse(raw);
        return c.key === key ? (c.out as TopoOutput) : null;
    } catch {
        return null;
    }
}

function writeCache(key: string, out: TopoOutput) {
    try {
        const raw = JSON.stringify({ key, out: { ...out, islands: [], field: undefined } });
        if (raw.length < CACHE_MAX) localStorage.setItem(CACHE_KEY, raw);
    } catch {
        /* quota or private mode: caching is optional */
    }
}

/**
 * Procedural topography behind the page: one heightfield, kept clear of all text,
 * built in a worker from the page's measured content and drawn as banded SVG contours.
 */
const TopoIslands: React.FC<{ rootRef: React.RefObject<HTMLElement | null> }> = ({ rootRef }) => {
    const P = useTopoParams();
    const [out, setOut] = useState<TopoOutput | null>(null);
    const [obstacles, setObstacles] = useState<Obstacles | null>(null);
    const paramsRef = useRef(P);
    paramsRef.current = P;

    const worker = useRef<Worker | null>(null);
    const busy = useRef(false);
    const pending = useRef<{ key: string; input: TopoInput } | null>(null);
    const inflight = useRef("");
    const sig = useRef("");
    const last = useRef({ w: 0, h: 0 });
    const settled = useRef(!document.fonts);
    const debounce = useRef(0);
    const lastInput = useRef<TopoInput | null>(null);
    const fieldAsked = useRef("");
    const svg = useRef<SVGSVGElement>(null);

    // The worker is only started when there's something to compute (a cache miss).
    const send = useCallback((key: string, input: TopoInput) => {
        if (!worker.current) {
            const w = new Worker(new URL("../topo/topo.worker.ts", import.meta.url), { type: "module" });
            w.onmessage = (e: MessageEvent<{ out: TopoOutput }>) => {
                busy.current = false;
                writeCache(inflight.current, e.data.out);
                // Ignore a result the page has moved on from (e.g. a cache hit landed meanwhile).
                if (inflight.current === sig.current) setOut(e.data.out);
                const next = pending.current;
                pending.current = null;
                if (next) send(next.key, next.input);
            };
            worker.current = w;
        }
        if (busy.current) {
            pending.current = { key, input }; // only the newest request matters
            return;
        }
        busy.current = true;
        inflight.current = key;
        worker.current.postMessage({ input });
    }, []);

    useEffect(
        () => () => {
            worker.current?.terminate();
            worker.current = null;
            busy.current = false;
        },
        [],
    );

    const update = useCallback(() => {
        const root = rootRef.current;
        if (!root) return;
        const params = paramsRef.current;
        const obs = measureObstacles(root, { rules: params.avoidRules > 0 });
        if (!obs.W || !obs.H) return;
        last.current = { w: obs.W, h: obs.H };
        if (params.debug) setObstacles(obs);
        const key = `${obs.W}x${obs.H}|${quadSig(obs.text)}|${quadSig(obs.rules)}|${shapeSig(params)}`;
        const input: TopoInput = { W: obs.W, H: obs.H, vh: window.innerHeight, text: obs.text, rules: obs.rules, params, wantField: params.fxLook > 0 };
        if (key === sig.current) return;
        lastInput.current = input;
        const cached = readCache(key);
        if (cached) {
            sig.current = key;
            pending.current = null;
            clearTimeout(debounce.current);
            setOut(cached);
            return;
        }
        // Don't compute a layout that's about to change: wait for web fonts, then let bursts of
        // reflow coalesce into one request. (A cache hit above is still shown immediately.)
        if (!settled.current) return;
        sig.current = key;
        clearTimeout(debounce.current);
        debounce.current = window.setTimeout(() => send(key, input), TUNER_ENABLED ? 0 : 120);
    }, [rootRef, send]);

    // The effect draws from the heightfield, which isn't cached: fetch it when the drawing lacks one.
    const fxOn = P.fxLook > 0;
    useEffect(() => {
        const input = lastInput.current;
        if (!fxOn || !out || out.field || !input || fieldAsked.current === sig.current) return;
        fieldAsked.current = sig.current;
        send(sig.current, { ...input, wantField: true });
    }, [fxOn, out, send]);

    const fxKey = fxSig(P);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the effect's own settings
    const fx = useMemo(() => fxFromParams(P), [fxKey]);
    const source = useMemo<FxSource | null>(() => {
        if (!out?.field) return null;
        const bands = out.bands, H = out.H, minorW = P.strokeWidth, indexW = P.indexWidth;
        const paths = new Map<number, [Path2D | null, Path2D | null]>(); // built as first needed
        return {
            field: out.field,
            sea: P.seaLevel,
            step: P.interval,
            every: Math.max(1, Math.round(P.indexEvery)),
            // The same paths as the <svg>, for the effect to crossfade from.
            paint(ctx, r, ink) {
                ctx.strokeStyle = ink;
                ctx.lineJoin = ctx.lineCap = "round";
                const pad = Math.max(minorW, indexW) + 8; // smoothed curves overshoot their points a little
                for (const b of bands) {
                    if (b.y > r.y1 + pad || (b.y1 ?? H) < r.y0 - pad) continue;
                    let p = paths.get(b.y);
                    if (!p) paths.set(b.y, (p = [b.minor ? new Path2D(b.minor) : null, b.index ? new Path2D(b.index) : null]));
                    ctx.lineWidth = minorW;
                    if (p[0]) ctx.stroke(p[0]);
                    ctx.lineWidth = indexW;
                    if (p[1]) ctx.stroke(p[1]);
                }
            },
        };
    }, [out, P.seaLevel, P.interval, P.indexEvery, P.strokeWidth, P.indexWidth]);
    const lineOpacity = `calc(var(--topo-opacity) * ${P.opacity})`;

    // Rebuild whenever the shape-affecting parameters change (only ever in dev).
    const pSig = shapeSig(P);
    useEffect(() => {
        update();
    }, [update, pSig, P.debug]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        // Re-measure as fonts and images settle and the page reflows; cheap when nothing moved.
        const timers = [60, 900, 2500].map((ms) => window.setTimeout(update, ms));
        let raf = 0;
        const settle = () => {
            settled.current = true;
            update();
        };
        document.fonts?.ready.then(settle, settle);
        timers.push(window.setTimeout(settle, 2000)); // fallback if fonts never report ready
        const ro = new ResizeObserver(() => {
            if (Math.abs(root.offsetWidth - last.current.w) > 2 || Math.abs(root.offsetHeight - last.current.h) > 2) {
                cancelAnimationFrame(raf);
                raf = requestAnimationFrame(update);
            }
        });
        ro.observe(root);
        window.addEventListener("load", update);
        return () => {
            timers.forEach(clearTimeout);
            clearTimeout(debounce.current);
            cancelAnimationFrame(raf);
            ro.disconnect();
            window.removeEventListener("load", update);
        };
    }, [update, rootRef]);

    return (
        <div data-isles="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]" style={{ contain: "strict" }}>
            {out && (
                <svg
                    ref={svg}
                    className="topo-in absolute top-0 left-0 block"
                    width={out.W}
                    height={out.H}
                    style={{ opacity: lineOpacity }}
                    fill="none"
                    stroke="var(--color-ink)"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                >
                    {/* One pair of paths per horizontal band: painting a screenful only touches nearby bands. */}
                    {out.bands.map((b) => (
                        <g key={b.y}>
                            {b.minor && <path d={b.minor} strokeWidth={P.strokeWidth} />}
                            {b.index && <path d={b.index} strokeWidth={P.indexWidth} />}
                        </g>
                    ))}
                </svg>
            )}
            <TopoFx source={source} settings={fx} lineArt={svg} baseOpacity="var(--topo-opacity)" lineOpacity={P.opacity} />
            {TUNER_ENABLED && P.debug > 0 && out && obstacles && <DebugOverlay out={out} obs={obstacles} showRules={P.avoidRules > 0} />}
        </div>
    );
};

/** Tuner aid: content rectangles in red, divider lines in orange, island ellipses in blue. */
const DebugOverlay: React.FC<{ out: TopoOutput; obs: Obstacles; showRules: boolean }> = ({ out, obs, showRules }) => {
    const rects = (q: Float32Array, color: string) => {
        const els = [];
        for (let i = 0; i + 3 < q.length; i += 4) {
            els.push(<rect key={i} x={q[i]} y={q[i + 1]} width={q[i + 2]} height={q[i + 3]} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={0.5} />);
        }
        return els;
    };
    const kb = Math.round(out.bands.reduce((n, b) => n + b.minor.length + b.index.length, 0) / 1024);
    return (
        <svg className="absolute top-0 left-0 block" width={out.W} height={out.H}>
            {rects(obs.text, "#e5484d")}
            {showRules && rects(obs.rules, "#f76b15")}
            {out.islands.map((i) => (
                <ellipse key={i.id} cx={i.cx} cy={i.cy} rx={i.a} ry={i.b} fill="none" stroke="#0090ff" strokeDasharray="4 3" />
            ))}
            <text x={8} y={out.H - 8} fontSize={11} fill="#0090ff" fontFamily="monospace">
                {out.mode} · {out.islands.length} islands · {out.points} points · {kb} KB · {out.ms} ms
            </text>
        </svg>
    );
};

export default TopoIslands;
