import { useEffect, useMemo, useRef } from "react";
import { FX_PLAY_EVENT, makeDriver, makeLook, type FxSettings } from "./index";
import type { FxDriver, FxMask, FxRect, FxSource } from "./types";

/** Page px drawn above and below the screen, so a fast scroll doesn't outrun the next frame. */
const OVERSCAN = 120;
/** Spacing (px) of the samples of the mask used to fade the lines; they're blended smoothly between. */
const GRID = 8;

function setClip(el: Element | null, css: string) {
    const s = (el as HTMLElement | SVGElement | null)?.style;
    if (s && s.clipPath !== css) s.clipPath = css;
}

/** clip-path keeping everything except the rect r (px). */
const holeClip = (r: FxRect) =>
    `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${r.x0}px ${r.y0}px, ${r.x1}px ${r.y0}px, ${r.x1}px ${r.y1}px, ${r.x0}px ${r.y1}px, ${r.x0}px ${r.y0}px, 0 0)`;

/**
 * The fade: the mask sampled every GRID px into a small alpha image, then stretched with smoothing
 * over the lines to erase them in proportion to the amount.
 */
class Fade {
    private cv = document.createElement("canvas");
    private ctx = this.cv.getContext("2d")!;
    private img: ImageData | null = null;

    /** Draws the erase image over r (page px) onto ctx, already transformed to page px. False if nothing is left of the lines. */
    erase(ctx: CanvasRenderingContext2D, mask: FxMask, r: FxRect): boolean {
        const gx0 = Math.floor(r.x0 / GRID), gy0 = Math.floor(r.y0 / GRID);
        const nx = Math.ceil(r.x1 / GRID) - gx0 + 1, ny = Math.ceil(r.y1 / GRID) - gy0 + 1;
        if (!this.img || this.img.width !== nx || this.img.height !== ny) {
            this.cv.width = nx; // exactly, so smoothing at the edges never reads stale pixels
            this.cv.height = ny;
            this.img = this.ctx.createImageData(nx, ny);
        }
        const d = this.img.data;
        let left = false;
        for (let j = 0, k = 3; j < ny; j++) {
            const y = (gy0 + j) * GRID;
            for (let i = 0; i < nx; i++, k += 4) {
                const a = mask.amount((gx0 + i) * GRID, y);
                if (a < 1) left = true;
                d[k] = Math.round(a * 255);
            }
        }
        if (!left) return false;
        this.ctx.putImageData(this.img, 0, 0);
        ctx.save();
        ctx.beginPath();
        ctx.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
        ctx.clip();
        ctx.globalCompositeOperation = "destination-out";
        ctx.imageSmoothingEnabled = true;
        // Sample (i, j) sits at its pixel's centre, on the grid point it was taken at.
        ctx.drawImage(this.cv, 0, 0, nx, ny, gx0 * GRID - GRID / 2, gy0 * GRID - GRID / 2, nx * GRID, ny * GRID);
        ctx.restore();
        return true;
    }
}

type Props = {
    source: FxSource | null;
    settings: FxSettings;
    /** The normal drawing; it's clipped away wherever the effect shows, and repainted faded on the canvas. */
    lineArt: React.RefObject<Element | null>;
    /** CSS opacity both the lines and the effect are multiples of. */
    baseOpacity: string;
    /** The real lines' opacity as a multiple of the base, so the faded copy matches them. */
    lineOpacity: number;
};

/**
 * Runs an effect over the terrain: a screen-sized canvas, kept over the visible part of a page-sized
 * positioned parent, that only animates while the driver has something to show.
 */
const TopoFx: React.FC<Props> = ({ source, settings, lineArt, baseOpacity, lineOpacity }) => {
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
    // Canvas alpha tops out at 1, so the canvas takes the larger multiple and each layer its share.
    const peak = Math.max(lineOpacity, settings.opacity, 1e-6);
    const alpha = useRef({ lines: 1, effect: 1 });
    alpha.current = { lines: Math.max(0, lineOpacity / peak), effect: Math.max(0, settings.opacity / peak) };

    const driver = useRef<FxDriver | null>(null);
    const started = useRef(false);
    const animating = useRef(false);

    useEffect(() => {
        const cv = canvas.current;
        if (!cv || !lookRef.current) return;
        const ctx = cv.getContext("2d")!;
        // The lines over the whole canvas, repainted only when the view, colour or drawing changes.
        const lines = document.createElement("canvas");
        const lctx = lines.getContext("2d")!;
        let linesKey = "", linesSrc: FxSource | null = null;
        const fade = new Fade();
        let raf = 0;

        const hide = () => {
            cv.style.display = "none";
            setClip(lineArt.current, "");
        };
        const reset = () => {
            animating.current = false;
            hide();
        };
        const loop = (now: number) => {
            const src = sourceRef.current, lk = lookRef.current, parent = cv.parentElement;
            const pr = parent?.getBoundingClientRect();
            const w = document.documentElement.clientWidth, h = window.innerHeight;
            const view = pr && { left: -pr.left, top: -pr.top, w, h, pageW: parent!.clientWidth, pageH: parent!.clientHeight };
            const mask = src && lk && view ? d.frame(now, view) : null;
            if (!mask || !src || !lk || !view) return reset();
            raf = requestAnimationFrame(loop);

            // The canvas covers the screen plus some overscan, on whole page pixels so its lines sit
            // exactly on the real ones.
            const left = Math.round(view.left), top = Math.round(view.top) - OVERSCAN, cw = w, chh = h + 2 * OVERSCAN;
            const b = mask.bounds;
            const r = {
                x0: Math.max(left, Math.floor(b.x0)),
                y0: Math.max(top, Math.floor(b.y0)),
                x1: Math.min(left + cw, Math.ceil(b.x1)),
                y1: Math.min(top + chh, Math.ceil(b.y1)),
            };
            if (r.x1 <= r.x0 || r.y1 <= r.y0) return hide(); // running, but not here

            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const W = Math.round(cw * dpr), H = Math.round(chh * dpr);
            if (cv.width !== W || cv.height !== H) {
                cv.width = W;
                cv.height = H;
                cv.style.width = `${cw}px`;
                cv.style.height = `${chh}px`;
            }
            // Checked on its own: this layer is new whenever the settings change, but the canvas
            // above keeps its size, so tying the two together left this one at 300×150.
            if (lines.width !== W || lines.height !== H) {
                lines.width = W;
                lines.height = H;
                linesKey = "";
            }
            cv.style.transform = `translate(${left}px, ${top}px)`;
            cv.style.display = "block";
            const ink = getComputedStyle(cv).color; // every frame, so a theme switch shows at once

            const key = `${left},${top},${dpr},${ink}`;
            if (key !== linesKey || src !== linesSrc) {
                lctx.setTransform(1, 0, 0, 1, 0, 0);
                lctx.clearRect(0, 0, W, H);
                lctx.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);
                src.paint(lctx, { x0: left, y0: top, x1: left + cw, y1: top + chh }, ink);
                linesKey = key;
                linesSrc = src;
            }

            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, W, H);
            // The lines under the effect, fading out as it comes in…
            const sx = (r.x0 - left) * dpr, sy = (r.y0 - top) * dpr, sw = (r.x1 - r.x0) * dpr, sh = (r.y1 - r.y0) * dpr;
            ctx.globalAlpha = alpha.current.lines;
            ctx.drawImage(lines, sx, sy, sw, sh, sx, sy, sw, sh);
            ctx.globalAlpha = 1;
            ctx.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);
            if (!fade.erase(ctx, mask, r)) {
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(sx, sy, sw, sh);
            }
            // …and the effect on top.
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = alpha.current.effect;
            lk.draw({ ctx, source: src, mask: { amount: mask.amount, bounds: r }, left, top, w: cw, h: chh, dpr, ink, time: now });

            ctx.globalAlpha = 1;
            setClip(lineArt.current, holeClip(r));
        };
        const wake = () => {
            if (animating.current) return;
            animating.current = true;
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
            style={{ display: "none", color: "var(--color-ink)", willChange: "transform", opacity: `calc(${baseOpacity} * ${peak})` }}
        />
    );
};

export default TopoFx;
