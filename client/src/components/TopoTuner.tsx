import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_PARAMS, topoStore, useTopoParams, type ParamKey, type TopoParams } from "../topo/params";
import {
    LOOKS, MACROS, PARAM_GROUPS, applyMacro, controlPatch, controlValue, fetchSaved, fxSpecsFor, lookParams, macroValue, surpriseParams, writeSaved,
    type ParamSpec, type SavedFile,
} from "../topo/tuning";
import { playTopoFx } from "../topo/fx";

const OPEN_GROUPS = new Set(["Placement", "Text clearance", "Connection"]);
const btn = "cursor-pointer rounded border border-rule px-2 py-1 hover:bg-ink/10 disabled:cursor-default disabled:opacity-40";
type Tab = "simple" | "advanced" | "saved";

/**
 * Dev-only editor for the procedural topography (production builds don't include it).
 * Simple: a few controls that each move a coherent group of parameters. Advanced: every
 * parameter. Saved: named presets in src/topo/saved.json; the published one is what
 * production serves.
 */
const TopoTuner: React.FC = () => {
    const P = useTopoParams();
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<Tab>("simple");

    return createPortal(
        <div className="fixed bottom-3 left-3 z-[100] font-mono text-[11px] text-ink">
            {open ? (
                <div className="flex max-h-[85vh] w-80 flex-col rounded-md border border-rule bg-paper/95 shadow-lg backdrop-blur">
                    <div className="flex items-center gap-1 border-b border-rule p-2">
                        <strong className="mr-auto">Topography</strong>
                        {(["simple", "advanced", "saved"] as const).map((t) => (
                            <button key={t} className={`${btn} capitalize ${tab === t ? "bg-ink/15" : ""}`} aria-pressed={tab === t} onClick={() => setTab(t)}>
                                {t}
                            </button>
                        ))}
                        <button className={btn} onClick={() => setOpen(false)} aria-label="Close">×</button>
                    </div>
                    <div className="overflow-y-auto p-2">
                        {tab === "simple" && <SimpleTab P={P} />}
                        {tab === "advanced" && <AdvancedTab P={P} />}
                        {tab === "saved" && <SavedTab P={P} />}
                    </div>
                </div>
            ) : (
                <button className={`${btn} bg-paper/90`} onClick={() => setOpen(true)}>topo</button>
            )}
        </div>,
        document.body,
    );
};

const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="mt-3 mb-1 font-bold tracking-wider text-sub uppercase first:mt-0">{children}</div>
);

const Choice: React.FC<{ spec: ParamSpec; P: TopoParams }> = ({ spec, P }) => (
    <div className="py-0.5" title={spec.hint}>
        <span className={P[spec.key] !== DEFAULT_PARAMS[spec.key] ? "text-accent" : ""}>{spec.label}</span>
        <div className="mt-0.5 flex gap-1">
            {spec.options!.map((label, v) => (
                <button
                    key={label}
                    className={`${btn} flex-1 ${P[spec.key] === v ? "bg-ink/15" : ""}`}
                    aria-pressed={P[spec.key] === v}
                    onClick={() => topoStore.set(controlPatch(P, spec.key, v))}
                >
                    {label}
                </button>
            ))}
        </div>
    </div>
);

const Slider: React.FC<{ spec: ParamSpec; P: TopoParams }> = ({ spec: s, P }) => (
    <label className="block py-0.5" title={s.hint}>
        <span className="flex justify-between">
            <span className={controlValue(P, s.key) !== DEFAULT_PARAMS[s.key] ? "text-accent" : ""}>{s.label}</span>
            <span>{controlValue(P, s.key)}</span>
        </span>
        <input
            type="range"
            className="w-full accent-[var(--color-accent)]"
            min={s.min}
            max={s.max}
            step={s.step}
            value={controlValue(P, s.key)}
            onChange={(e) => topoStore.set(controlPatch(P, s.key, Number(e.target.value)))}
        />
    </label>
);

const Control: React.FC<{ spec: ParamSpec; P: TopoParams }> = ({ spec, P }) =>
    spec.options ? <Choice spec={spec} P={P} /> : <Slider spec={spec} P={P} />;

const specOf = (key: ParamKey) => PARAM_GROUPS.flatMap((g) => g.params).find((p) => p.key === key)!;

const SimpleTab: React.FC<{ P: TopoParams }> = ({ P }) => (
    <>
        <Heading>Looks</Heading>
        <div className="flex flex-wrap gap-1">
            {LOOKS.map((l) => (
                <button key={l.name} className={btn} title={l.hint} onClick={() => topoStore.replace(lookParams(l, P))}>
                    {l.name}
                </button>
            ))}
        </div>

        <Heading>Layout</Heading>
        <div className="flex items-center gap-1">
            <span className="mr-auto">Seed {P.seed}</span>
            <button className={btn} onClick={() => topoStore.set({ seed: Math.floor(Math.random() * 10000) })} title="Same settings, different islands">
                New seed
            </button>
            <button className={btn} onClick={() => topoStore.replace(surpriseParams(P))} title="Random positions for every control below, and a new seed">
                Surprise me
            </button>
        </div>
        <Choice spec={specOf("placement")} P={P} />

        <Heading>Adjust</Heading>
        {MACROS.map((m) => {
            const v = macroValue(m, P);
            return (
                <label key={m.key} className="block py-1">
                    <span className="flex justify-between">
                        <span>{m.label}</span>
                        <span className="text-sub">{Math.round(v * 100)}</span>
                    </span>
                    <input
                        type="range"
                        className="w-full accent-[var(--color-accent)]"
                        min={0}
                        max={1}
                        step={0.01}
                        value={v}
                        onChange={(e) => topoStore.set(applyMacro(m, Number(e.target.value)))}
                    />
                    <span className="flex justify-between text-[10px] text-sub">
                        <span>{m.lo}</span>
                        <span>{m.hi}</span>
                    </span>
                </label>
            );
        })}

        <div className="mt-3 mb-1 flex items-center">
            <span className="mr-auto font-bold tracking-wider text-sub uppercase">Effect</span>
            {P.fxLook > 0 && P.fxTrigger !== 3 && (
                <button className={btn} onClick={playTopoFx} title="Run the wave now">Play</button>
            )}
        </div>
        {fxSpecsFor(P).map((s) => (
            <Control key={s.key} spec={s} P={P} />
        ))}

        <Heading>Debug</Heading>
        <Choice spec={specOf("debug")} P={P} />
    </>
);

const AdvancedTab: React.FC<{ P: TopoParams }> = ({ P }) => {
    const [copied, setCopied] = useState(false);
    const copy = async () => {
        const diff = Object.fromEntries((Object.keys(P) as ParamKey[]).filter((k) => P[k] !== DEFAULT_PARAMS[k]).map((k) => [k, P[k]]));
        await navigator.clipboard.writeText(JSON.stringify(diff, null, 4));
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
    };
    return (
        <>
            <div className="mb-2 flex gap-1">
                <button className={btn} onClick={copy} title="Copy values that differ from the defaults, as JSON">{copied ? "Copied" : "Copy changes"}</button>
                <button className={btn} onClick={() => topoStore.replace({ ...DEFAULT_PARAMS })}>Reset to defaults</button>
            </div>
            {PARAM_GROUPS.map((g) => (
                <details key={g.name} open={OPEN_GROUPS.has(g.name)} className="mb-2">
                    <summary className="cursor-pointer py-1 font-bold tracking-wider text-sub uppercase select-none">{g.name}</summary>
                    {g.params.map((s) => (
                        <Control key={s.key} spec={s} P={P} />
                    ))}
                </details>
            ))}
        </>
    );
};

const SavedTab: React.FC<{ P: TopoParams }> = ({ P }) => {
    const [file, setFile] = useState<SavedFile | null>(null);
    const [name, setName] = useState("");
    const [error, setError] = useState("");

    const reload = useCallback(() => {
        fetchSaved().then(setFile, (e) => setError(String(e)));
    }, []);
    useEffect(reload, [reload]);

    const commit = async (next: SavedFile) => {
        setError("");
        try {
            await writeSaved(next);
            setFile(next);
        } catch (e) {
            setError(String(e));
        }
    };

    if (!file) return <p className="text-sub">{error || "Loading…"}</p>;
    const trimmed = name.trim();
    const exists = file.presets.some((p) => p.name === trimmed);

    const save = () => {
        const entry = { name: trimmed, params: { ...P, debug: 0 }, savedAt: new Date().toISOString().slice(0, 16).replace("T", " ") };
        const presets = exists ? file.presets.map((p) => (p.name === trimmed ? entry : p)) : [...file.presets, entry];
        void commit({ ...file, presets });
        setName("");
    };

    return (
        <>
            <div className="flex gap-1">
                <input
                    className="min-w-0 flex-1 rounded border border-rule bg-transparent px-2 py-1"
                    placeholder="Name these settings"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && trimmed && save()}
                />
                <button className={btn} disabled={!trimmed} onClick={save}>{exists ? "Update" : "Save"}</button>
            </div>
            {error && <p className="mt-1 text-accent">{error}</p>}

            <Heading>Saved</Heading>
            {file.presets.length === 0 && <p className="text-sub">Nothing saved yet.</p>}
            <ul className="space-y-1">
                {file.presets.map((p) => {
                    const live = file.published === p.name;
                    return (
                        <li key={p.name} className={`rounded border p-1.5 ${live ? "border-accent" : "border-rule"}`}>
                            <div className="flex items-baseline gap-1">
                                <span className="mr-auto truncate font-bold">{p.name}</span>
                                {live && <span className="text-accent">published</span>}
                            </div>
                            <div className="text-[10px] text-sub">{p.savedAt}</div>
                            <div className="mt-1 flex gap-1">
                                <button className={btn} onClick={() => topoStore.replace({ ...DEFAULT_PARAMS, ...p.params })}>Load</button>
                                <button className={btn} onClick={() => void commit({ ...file, published: live ? null : p.name })}>
                                    {live ? "Unpublish" : "Publish"}
                                </button>
                                <button
                                    className={`${btn} ml-auto`}
                                    onClick={() => {
                                        if (confirm(`Delete "${p.name}"?`)) void commit({ published: live ? null : file.published, presets: file.presets.filter((x) => x !== p) });
                                    }}
                                >
                                    Delete
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ul>
            <p className="mt-2 text-[10px] text-sub">
                Saved to src/topo/saved.json. Production builds serve only the published preset ({file.published ?? "none, so the built-in defaults"}).
                Commit the file to ship it.
            </p>
        </>
    );
};

export default TopoTuner;
