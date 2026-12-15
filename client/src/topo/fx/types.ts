/*
 * The effect layer's contracts. Three independent parts, each swappable on its own:
 *
 *   FxSource  what is drawn: the terrain as a heightfield, plus its contour levels.
 *   FxDriver  when and where the effect shows: produces an FxMask per animation frame
 *             (a wave sweeping down the page, a spotlight under the pointer, ...).
 *   FxLook    how the effect looks: redraws the source inside the mask (ASCII, dither, ...).
 *
 * The runner (TopoFx.tsx) wires them together. It knows nothing about any particular driver
 * or look, and the rest of the site knows nothing about the effect beyond <TopoFx/>.
 * To change how the effect is triggered, write a new driver; to change its look, a new look.
 */

/** The terrain heightfield: bytes 0 (sea) to 255 (peak) on a grid of `cell` px from (x0, y0) in page px. */
export type FxField = { x0: number; y0: number; nx: number; ny: number; cell: number; data: Uint8Array };

export type FxSource = {
    field: FxField;
    /** Contour levels as 0..1 heights: the first line, the spacing, and every how many is an index line. */
    sea: number;
    step: number;
    every: number;
    /**
     * Paints the normal drawing inside a page rect, in page px, with `ink` as the line colour.
     * The runner fades this copy out under the effect, so the two looks crossfade smoothly.
     */
    paint(ctx: CanvasRenderingContext2D, rect: FxRect, ink: string): void;
};

export type FxRect = { x0: number; y0: number; x1: number; y1: number };

/** Where the effect shows right now, in page px (the field's coordinates), so it stays put as the page scrolls. */
export type FxMask = {
    /** 0 = normal line art, 1 = fully the effect, between = transitioning. */
    amount(x: number, y: number): number;
    /**
     * Rect outside which amount is 0. The runner hides the real drawing inside it (a clip: browsers
     * apply one without re-rasterising the drawing) and repaints it there itself, faded by amount.
     */
    bounds: FxRect;
};

/** The visible part of the page (page px), and the page's size. */
export type FxViewport = { left: number; top: number; w: number; h: number; pageW: number; pageH: number };

export interface FxDriver {
    /** The source is ready: automatic drivers may schedule their first run. */
    start(): void;
    /** Run once now if this driver supports it (the tuner's Play button). */
    play(): void;
    /** The mask for this frame, or null when idle (the runner then stops animating). */
    frame(now: number, view: FxViewport): FxMask | null;
    dispose(): void;
}

/** Drivers call wake() when they have something to show, to start the animation loop. */
export type FxDriverFactory<S> = (settings: S, wake: () => void) => FxDriver;

/** Everything a look needs for one frame. */
export type FxFrame = {
    ctx: CanvasRenderingContext2D;
    source: FxSource;
    /** Its bounds are already cut to the canvas. */
    mask: FxMask;
    /** The canvas's top-left in page px (the field's coordinates), and its size. */
    left: number;
    top: number;
    w: number;
    h: number;
    dpr: number;
    /** Line colour, as any CSS colour. */
    ink: string;
    /** Milliseconds, for animation. */
    time: number;
};

export interface FxLook {
    draw(frame: FxFrame): void;
}
