import { useState } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_PARAMS, PARAM_GROUPS, topoStore, useTopoParams, type ParamKey } from "../topo/params";

const OPEN_GROUPS = new Set(["Placement", "Text clearance", "Connection"]);

/**
 * Live editor for the procedural topography. Shown in dev, or with ?topo in the URL.
 * Changes persist to localStorage; "Copy" puts the current values on the clipboard
 * so they can be pasted into DEFAULT_PARAMS in src/topo/params.ts.
 */
const TopoTuner: React.FC = () => {
    const P = useTopoParams();
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        const diff = Object.fromEntries((Object.keys(P) as ParamKey[]).filter((k) => P[k] !== DEFAULT_PARAMS[k]).map((k) => [k, P[k]]));
        await navigator.clipboard.writeText(JSON.stringify({ ...diff }, null, 4));
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
    };

    const btn = "cursor-pointer rounded border border-rule px-2 py-1 hover:bg-ink/10";

    return createPortal(
        <div className="fixed bottom-3 left-3 z-[100] font-mono text-[11px] text-ink">
            {open ? (
                <div className="flex max-h-[85vh] w-72 flex-col rounded-md border border-rule bg-paper/95 shadow-lg backdrop-blur">
                    <div className="flex items-center gap-1.5 border-b border-rule p-2">
                        <strong className="mr-auto">Topography</strong>
                        <button className={btn} onClick={() => topoStore.set({ seed: Math.floor(Math.random() * 10000) })}>Reseed</button>
                        <button className={btn} onClick={copy} title="Copy changed values as JSON">{copied ? "Copied" : "Copy"}</button>
                        <button className={btn} onClick={() => topoStore.reset()}>Reset</button>
                        <button className={btn} onClick={() => setOpen(false)} aria-label="Close">×</button>
                    </div>
                    <div className="overflow-y-auto p-2">
                        {PARAM_GROUPS.map((g) => (
                            <details key={g.name} open={OPEN_GROUPS.has(g.name)} className="mb-2">
                                <summary className="cursor-pointer select-none py-1 font-bold uppercase tracking-wider text-sub">{g.name}</summary>
                                {g.params.map((s) =>
                                    s.options ? (
                                        <div key={s.key} className="py-0.5" title={s.hint}>
                                            <span className={P[s.key] !== DEFAULT_PARAMS[s.key] ? "text-accent" : ""}>{s.label}</span>
                                            <div className="mt-0.5 flex gap-1">
                                                {s.options.map((label, v) => (
                                                    <button
                                                        key={label}
                                                        className={`${btn} flex-1 ${P[s.key] === v ? "bg-ink/15" : ""}`}
                                                        aria-pressed={P[s.key] === v}
                                                        onClick={() => topoStore.set({ [s.key]: v })}
                                                    >
                                                        {label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                    <label key={s.key} className="block py-0.5" title={s.hint}>
                                        <span className="flex justify-between">
                                            <span className={P[s.key] !== DEFAULT_PARAMS[s.key] ? "text-accent" : ""}>{s.label}</span>
                                            <span>{P[s.key]}</span>
                                        </span>
                                        <input
                                            type="range"
                                            className="w-full accent-[var(--color-accent)]"
                                            min={s.min}
                                            max={s.max}
                                            step={s.step}
                                            value={P[s.key]}
                                            onChange={(e) => topoStore.set({ [s.key]: Number(e.target.value) })}
                                        />
                                    </label>
                                    ),
                                )}
                            </details>
                        ))}
                    </div>
                </div>
            ) : (
                <button className={`${btn} bg-paper/90`} onClick={() => setOpen(true)}>topo</button>
            )}
        </div>,
        document.body,
    );
};

export default TopoTuner;
