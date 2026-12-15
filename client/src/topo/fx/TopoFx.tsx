import { useEffect, useMemo, useRef } from "react";
import { FX_PLAY_EVENT, makeDriver, makeLook, type FxSettings } from "./index";
import type { FxDriver, FxSource } from "./types";

function setClip(el: Element | null, css: string) {
    const s = (el as HTMLElement | SVGElement | null)?.style;
    if (s && s.clipPath !== css) s.clipPath = css;
}

type Props = {
    source: FxSource | null;
    settings: FxSettings;
    /** The normal drawing; it's clipped away wherever the effect shows. */
    lineArt: React.RefObject<Element | null>;
    style?: React.CSSProperties;
};

/**
 * Runs an effect over the terrain: a viewport-sized canvas, inside a page-sized positioned
 * parent, that only animates while the driver has something to show.
 */
const TopoFx: React.FC<Props> = ({ source, settings, lineArt, style }) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    const sourceRef = useRef(source);
    sourceRef.current = source;

    const { wave, hover, ascii, dither } = settings;
    const driverKey = JSON.stringify([settings.look !== "off", settings.trigger, wave, hover]);
    const lookKey = JSON.stringify([settings.look, ascii, dither]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt only when its own settings change
    const look = useMemo(() => makeLook(settings), [lookKey]);
    const lookRef = useRef(look);
    lookRef.current = look;

    const driver = useRef<FxDriver | null>(null);
    const started = useRef(false);
    const animating = useRef(false);

    useEffect(() => {
        const cv = canvas.current;
        if (!cv || !lookRef.current) return;
        const ctx = cv.getContext("2d")!;
        let raf = 0, ink = "";

        const reset = () => {
            animating.current = false;
            cv.style.display = "none";
            setClip(lineArt.current, "");
        };
        const loop = (now: number) => {
            const src = sourceRef.current, lk = lookRef.current, parent = cv.parentElement;
            const w = document.documentElement.clientWidth, h = window.innerHeight;
            const mask = src && lk && parent ? d.frame(now, { w, h }) : null;
            if (!mask || !src || !lk || !parent) return reset();

            const dpr = Math.min(2, window.devicePixelRatio || 1);
            if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
                cv.width = Math.round(w * dpr);
                cv.height = Math.round(h * dpr);
                cv.style.width = `${w}px`;
                cv.style.height = `${h}px`;
            }
            const r = parent.getBoundingClientRect(), left = -r.left, top = -r.top;
            cv.style.transform = `translate(${left}px, ${top}px)`;
            cv.style.display = "block";
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, cv.width, cv.height);
            lk.draw({ ctx, source: src, mask, left, top, w, h, dpr, ink, time: now });

            setClip(lineArt.current, mask.clip(left, top));
            raf = requestAnimationFrame(loop);
        };
        const wake = () => {
            if (animating.current) return;
            animating.current = true;
            ink = getComputedStyle(cv).color; // follows the current palette
            raf = requestAnimationFrame(loop);
        };

        // Settings are captured by driverKey.
        const d = makeDriver(settings, wake);
        driver.current = d;
        started.current = false;
        if (sourceRef.current) {
            started.current = true;
            d.start();
        }
        const play = () => d.play();
        window.addEventListener(FX_PLAY_EVENT, play);
        const art = lineArt.current;
        return () => {
            window.removeEventListener(FX_PLAY_EVENT, play);
            cancelAnimationFrame(raf);
            d.dispose();
            driver.current = null;
            animating.current = false;
            cv.style.display = "none";
            setClip(art, "");
        };
    }, [driverKey, lineArt]); // eslint-disable-line react-hooks/exhaustive-deps

    // Automatic drivers start once there is terrain to draw (not again on every re-layout).
    useEffect(() => {
        if (source && driver.current && !started.current) {
            started.current = true;
            driver.current.start();
        }
    }, [source]);

    if (settings.look === "off") return null;
    return (
        <canvas
            ref={canvas}
            className="absolute top-0 left-0"
            style={{ display: "none", color: "var(--color-ink)", willChange: "transform", ...style }}
        />
    );
};

export default TopoFx;
