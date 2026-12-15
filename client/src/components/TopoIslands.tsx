import { useCallback, useEffect, useRef, useState } from "react";
import { measureObstacles, type Obstacles } from "../topo/measure";
import { STYLE_KEYS, useTopoParams, type ParamKey, type TopoParams } from "../topo/params";
import type { TopoInput, TopoOutput } from "../topo/terrain";

const quadSig = (q: Float32Array) => {
    let h = q.length;
    for (let i = 0; i < q.length; i++) h = (h * 31 + Math.round(q[i])) | 0;
    return h;
};
const shapeSig = (p: TopoParams) =>
    (Object.keys(p) as ParamKey[]).filter((k) => !STYLE_KEYS.has(k)).map((k) => p[k]).join(",");

/**
 * Procedural topography behind the page: one heightfield, kept clear of all text,
 * built in a worker from the page's measured content and drawn as SVG contours.
 */
const TopoIslands: React.FC<{ rootRef: React.RefObject<HTMLElement | null> }> = ({ rootRef }) => {
    const P = useTopoParams();
    const [out, setOut] = useState<TopoOutput | null>(null);
    const [obstacles, setObstacles] = useState<Obstacles | null>(null);
    const paramsRef = useRef(P);
    paramsRef.current = P;

    const worker = useRef<Worker | null>(null);
    const busy = useRef(false);
    const pending = useRef<TopoInput | null>(null);
    const seq = useRef(0);
    const sig = useRef("");
    const last = useRef({ w: 0, h: 0 });

    const send = useCallback((input: TopoInput) => {
        const w = worker.current;
        if (!w) return;
        if (busy.current) {
            pending.current = input; // only the newest request matters
            return;
        }
        busy.current = true;
        w.postMessage({ seq: ++seq.current, input });
    }, []);

    useEffect(() => {
        const w = new Worker(new URL("../topo/topo.worker.ts", import.meta.url), { type: "module" });
        w.onmessage = (e: MessageEvent<{ seq: number; out: TopoOutput }>) => {
            busy.current = false;
            setOut(e.data.out);
            const next = pending.current;
            pending.current = null;
            if (next) send(next);
        };
        worker.current = w;
        return () => {
            w.terminate();
            worker.current = null;
            busy.current = false;
        };
    }, [send]);

    const update = useCallback(() => {
        const root = rootRef.current;
        if (!root || !worker.current) return;
        const obs = measureObstacles(root);
        if (!obs.W || !obs.H) return;
        last.current = { w: obs.W, h: obs.H };
        const params = paramsRef.current;
        const s = `${obs.W}x${obs.H}|${quadSig(obs.text)}|${quadSig(obs.rules)}|${shapeSig(params)}`;
        if (params.debug) setObstacles(obs);
        if (s === sig.current) return;
        sig.current = s;
        send({ W: obs.W, H: obs.H, vh: window.innerHeight, text: obs.text, rules: obs.rules, params });
    }, [rootRef, send]);

    // Rebuild whenever the shape-affecting parameters change.
    const pSig = shapeSig(P);
    useEffect(() => {
        update();
    }, [update, pSig, P.debug]);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        // Re-measure as fonts and images settle and the page reflows.
        const timers = [60, 900, 2500].map((ms) => window.setTimeout(update, ms));
        let raf = 0;
        document.fonts?.ready.then(update).catch(() => { });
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
            cancelAnimationFrame(raf);
            ro.disconnect();
            window.removeEventListener("load", update);
        };
    }, [update, rootRef]);

    return (
        <div data-isles="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]">
            {out && (
                <svg
                    className="absolute top-0 left-0 block"
                    width={out.W}
                    height={out.H}
                    style={{ opacity: `calc(var(--topo-opacity) * ${P.opacity})` }}
                    fill="none"
                    stroke="var(--color-ink)"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                >
                    <path d={out.minor} strokeWidth={P.strokeWidth} />
                    <path d={out.index} strokeWidth={P.indexWidth} />
                </svg>
            )}
            {P.debug > 0 && out && obstacles && <DebugOverlay out={out} obs={obstacles} showRules={P.avoidRules > 0} />}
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
    return (
        <svg className="absolute top-0 left-0 block" width={out.W} height={out.H}>
            {rects(obs.text, "#e5484d")}
            {showRules && rects(obs.rules, "#f76b15")}
            {out.islands.map((i) => (
                <ellipse key={i.id} cx={i.cx} cy={i.cy} rx={i.a} ry={i.b} fill="none" stroke="#0090ff" strokeDasharray="4 3" />
            ))}
            <text x={8} y={out.H - 8} fontSize={11} fill="#0090ff" fontFamily="monospace">
                {out.mode} · {out.islands.length} islands · {out.ms} ms
            </text>
        </svg>
    );
};

export default TopoIslands;
