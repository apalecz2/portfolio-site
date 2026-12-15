import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { COMBINATIONS, colorById } from "../palette/wada";
import { COMBINATION_COUNT, DEFAULTS, colorHex, paletteStore, usePalette, type Backdrop } from "../palette/theme";

const pad = (n: number) => String(n).padStart(3, "0");
const describe = (ids: readonly number[]) => ids.map((id) => colorById(id).name).join(" · ");

/** Colour blocks for one combination. Four-colour plates use the book's cross layout when `cross` is set. */
const Swatches: React.FC<{ ids: readonly number[]; cross?: boolean; className?: string }> = ({ ids, cross, className = "" }) => {
    if (cross && ids.length === 4) {
        const [top, left, right, bottom] = ids;
        const cell = (id: number, area: string) => <div key={area} style={{ background: colorHex(id), gridArea: area }} />;
        return (
            <div className={`grid grid-cols-4 grid-rows-3 ${className}`} style={{ gridTemplateAreas: '". t t ." "l l r r" ". b b ."' }}>
                {cell(top, "t")}
                {cell(left, "l")}
                {cell(right, "r")}
                {cell(bottom, "b")}
            </div>
        );
    }
    return (
        <div className={`flex ${className}`}>
            {ids.map((id, i) => (
                <div key={i} className="flex-1" style={{ background: colorHex(id) }} />
            ))}
        </div>
    );
};

/** Choose what colours the page background: auto, plain neutral, or one colour of the combination, plus how strongly. */
const BackdropControls: React.FC<{ ids: readonly number[]; backdrop: Backdrop; btn: string }> = ({ ids, backdrop, btn }) => {
    const on = (src: Backdrop["source"]) => backdrop.source === src;
    const pressed = (src: Backdrop["source"]) => `${btn} ${on(src) ? "bg-ink/10" : ""}`;
    return (
        <div className="mt-2 space-y-1.5 border-t border-rule pt-2">
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Background colour">
                <span className="mr-1 text-sub">Background</span>
                <button className={pressed("auto")} aria-pressed={on("auto")} onClick={() => paletteStore.setBackdrop({ source: "auto" })} title="Use a pale colour from the combination if there is one">
                    Auto
                </button>
                <button className={pressed("plain")} aria-pressed={on("plain")} onClick={() => paletteStore.setBackdrop({ source: "plain" })} title="Plain off-white / near-black">
                    Plain
                </button>
                {ids.map((id, i) => (
                    <button
                        key={i}
                        className={`size-6 cursor-pointer rounded border border-rule ${on(i) ? "ring-2 ring-ink ring-offset-1 ring-offset-paper" : "hover:ring-1 hover:ring-rule"}`}
                        style={{ background: colorHex(id) }}
                        aria-pressed={on(i)}
                        aria-label={`Tint background with ${colorById(id).english}`}
                        title={`Tint background with ${colorById(id).name}`}
                        onClick={() => paletteStore.setBackdrop({ source: i })}
                    />
                ))}
            </div>
            <label className={`flex items-center gap-2 ${backdrop.source === "plain" ? "opacity-40" : ""}`}>
                <span className="text-sub">Tint</span>
                <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(backdrop.strength * 100)}
                    disabled={backdrop.source === "plain"}
                    onChange={(e) => paletteStore.setBackdrop({ strength: Number(e.target.value) / 100 })}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="flex-1 accent-[var(--color-ink)]"
                    aria-label="Background tint strength"
                />
                <span className="w-8 text-right text-sub">{Math.round(backdrop.strength * 100)}%</span>
            </label>
        </div>
    );
};

const FILTERS = [
    { size: 0, label: "All" },
    { size: 2, label: "2色" },
    { size: 3, label: "3色" },
    { size: 4, label: "4色" },
] as const;

/**
 * Re-themes the site with one of the 348 colour combinations from Sanzo Wada's
 * 配色総鑑 (A Dictionary of Color Combinations). The choice persists across visits.
 */
const PalettePicker: React.FC = () => {
    const { n: current, backdrop } = usePalette();
    const [open, setOpen] = useState(false);
    const [size, setSize] = useState<0 | 2 | 3 | 4>(0);
    const selectedRef = useRef<HTMLButtonElement | null>(null);
    const panelRef = useRef<HTMLDivElement | null>(null);

    const list = useMemo(
        () => COMBINATIONS.map((ids, i) => ({ n: i + 1, ids })).filter((c) => size === 0 || c.ids.length === size),
        [size],
    );

    useEffect(() => {
        if (open) selectedRef.current?.scrollIntoView({ block: "nearest" });
    }, [open, size]);

    useEffect(() => {
        if (open) panelRef.current?.focus();
    }, [open]);

    const step = (d: 1 | -1) => {
        const next = current === null ? (d > 0 ? 1 : COMBINATION_COUNT) : ((current - 1 + d + COMBINATION_COUNT) % COMBINATION_COUNT) + 1;
        paletteStore.set(next);
    };
    const shuffle = () => {
        let n: number;
        do n = 1 + Math.floor(Math.random() * COMBINATION_COUNT);
        while (n === current);
        paletteStore.set(n);
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
        else if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
    };

    const btn = "cursor-pointer rounded border border-rule px-2 py-1 hover:bg-ink/10";
    const ids = current === null ? null : COMBINATIONS[current - 1];

    return createPortal(
        <div className="fixed right-3 bottom-3 z-[100] font-mono text-[11px] text-ink">
            {open ? (
                <div
                    ref={panelRef}
                    role="dialog"
                    aria-label="Colour palette"
                    tabIndex={-1}
                    onKeyDown={onKeyDown}
                    className="flex max-h-[85vh] w-[min(20rem,calc(100vw-1.5rem))] flex-col rounded-md border border-rule bg-paper/95 shadow-lg backdrop-blur outline-none"
                >
                    <div className="flex items-center gap-1.5 border-b border-rule p-2">
                        <strong className="mr-auto">配色 {current === null ? "Default" : `No. ${pad(current)}`}</strong>
                        <button className={btn} onClick={() => step(-1)} aria-label="Previous combination">←</button>
                        <button className={btn} onClick={() => step(1)} aria-label="Next combination">→</button>
                        <button className={btn} onClick={shuffle}>Shuffle</button>
                        <button className={btn} onClick={() => setOpen(false)} aria-label="Close">×</button>
                    </div>

                    <div className="border-b border-rule p-2">
                        {ids ? (
                            <>
                                <Swatches ids={ids} cross className="mb-2 h-20 overflow-hidden rounded-sm" />
                                <ul className="space-y-1">
                                    {ids.map((id, i) => {
                                        const c = colorById(id);
                                        return (
                                            <li key={i} className="flex items-center gap-2">
                                                <span className="size-3 shrink-0 rounded-sm border border-rule" style={{ background: colorHex(id) }} />
                                                <span className="font-serif text-[13px]">{c.name}</span>
                                                <span className="truncate text-sub">{c.english}</span>
                                                <span className="ml-auto text-sub">{colorHex(id)}</span>
                                            </li>
                                        );
                                    })}
                                </ul>
                                <BackdropControls ids={ids} backdrop={backdrop} btn={btn} />
                            </>
                        ) : (
                            <div className="space-y-1.5">
                                {(["light", "dark"] as const).map((mode) => {
                                    const d = DEFAULTS[mode];
                                    return (
                                        <div key={mode} className="flex items-center gap-2">
                                            <Swatches ids={COMBINATIONS[d.n - 1]} className="h-4 w-14 overflow-hidden rounded-[2px]" />
                                            <span>
                                                {mode === "light" ? "Light" : "Dark"}: No. {pad(d.n)}
                                            </span>
                                            <span className="ml-auto text-sub">{Math.round(d.backdrop.strength * 100)}% tint</span>
                                        </div>
                                    );
                                })}
                                <p className="text-sub">The site's defaults. Pick one of Sanzo Wada's 348 combinations below to use it in both modes.</p>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-1 border-b border-rule p-2">
                        {FILTERS.map((f) => (
                            <button
                                key={f.size}
                                className={`${btn} ${size === f.size ? "bg-ink/10" : ""}`}
                                aria-pressed={size === f.size}
                                onClick={() => setSize(f.size)}
                            >
                                {f.label}
                            </button>
                        ))}
                        <button className={`${btn} ml-auto`} onClick={() => paletteStore.set(null)} disabled={current === null}>
                            Default
                        </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 overflow-y-auto p-2">
                        {list.map(({ n, ids: c }) => (
                            <button
                                key={n}
                                ref={n === current ? selectedRef : undefined}
                                onClick={() => paletteStore.set(n)}
                                aria-pressed={n === current}
                                aria-label={`Combination ${n}: ${describe(c)}`}
                                title={`${pad(n)} · ${describe(c)}`}
                                className={`cursor-pointer rounded-sm p-0.5 text-left ${n === current ? "ring-2 ring-ink" : "hover:ring-1 hover:ring-rule"}`}
                            >
                                <Swatches ids={c} cross className="h-9 overflow-hidden rounded-[2px]" />
                                <span className="block pt-0.5 text-[10px] text-sub">{pad(n)}</span>
                            </button>
                        ))}
                    </div>
                </div>
            ) : (
                <button
                    className={`${btn} flex items-center gap-1.5 bg-paper/90`}
                    onClick={() => setOpen(true)}
                    aria-label="Change colour palette"
                >
                    {ids ? <Swatches ids={ids} className="h-3 w-8 overflow-hidden rounded-[2px]" /> : null}
                    配色{current === null ? "" : ` ${pad(current)}`}
                </button>
            )}
        </div>,
        document.body,
    );
};

export default PalettePicker;
