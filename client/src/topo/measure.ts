/** Elements that are content even without text of their own. */
const SOLID = "img, picture, video, canvas, iframe, svg, button, input, textarea, select, a, [role=img]";
/** Elements whose transform is a reveal in progress (see the Motion section of index.css). */
const REVEALING = "[data-rv], .rv-line > span";
/** Never obstacles: the islands themselves, the sticky header (reserved separately), and overlays. */
const SKIP = "[data-isles], header, [data-modal], script, style, noscript";

export type Obstacles = { W: number; H: number; text: Float32Array; rules: Float32Array };

/**
 * Collect everything a reader looks at as page-space rectangles: every rendered line of
 * text (via Range rects, so the footer and plain spans count too), media and controls,
 * plus (optionally) visible border lines as a separate set.
 */
export function measureObstacles(root: HTMLElement, opts: { rules: boolean } = { rules: true }): Obstacles {
    const W = root.offsetWidth, H = root.offsetHeight;
    const rr = root.getBoundingClientRect();
    const k = rr.width / W || 1;
    const text: number[] = [], rules: number[] = [];
    // Content that is still rising into place (index.css: data-rv, .rv-line) is measured where it
    // will settle: its current offset, read from the live transform, is taken back out. (Overriding
    // the transform instead would cancel the reveal, and can't beat a running transition anyway.)
    const shifts = new Map<Element, [number, number]>();
    const shiftOf = (node: Node | null): [number, number] => {
        const el = (node instanceof Element ? node : node?.parentElement)?.closest(REVEALING);
        if (!el) return [0, 0];
        let s = shifts.get(el);
        if (!s) {
            const t = getComputedStyle(el).transform;
            const m = t && t !== "none" ? new DOMMatrixReadOnly(t) : null;
            s = m ? [m.m41, m.m42] : [0, 0];
            shifts.set(el, s);
        }
        return s;
    };
    const push = (out: number[], r: DOMRect | { left: number; top: number; width: number; height: number }, from: Node | null = null) => {
        if (r.width <= 0 || r.height <= 0) return;
        const [dx, dy] = shiftOf(from);
        out.push((r.left - dx - rr.left) / k, (r.top - dy - rr.top) / k, r.width / k, r.height / k);
    };

    // The header is sticky, so reserve its resting band at the top of the page. While the page is
    // scrolled, a stuck header's offsetTop includes the scroll distance, which would wall off
    // everything above the viewport; read it with stickiness briefly off (same frame, no repaint).
    const header = root.querySelector("header");
    if (header) {
        const prev = header.style.position;
        header.style.position = "relative";
        const bottom = header.offsetTop + header.offsetHeight;
        header.style.position = prev;
        text.push(-1e4, -1e4, 2e4 + W, 1e4 + bottom);
    }

    const range = document.createRange();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
            !n.nodeValue?.trim() || n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) push(text, r, n);
    }

    root.querySelectorAll(SOLID).forEach((el) => {
        if (el.closest(SKIP)) return;
        // A revealing image is scaled inside its frame: the frame is what it occupies.
        const box = el.matches(".rv-wipe img") ? el.parentElement! : el;
        push(text, box.getBoundingClientRect(), box);
    });

    // Border lines need a style lookup per element, so only gather them when they're obstacles.
    if (opts.rules) root.querySelectorAll("main *, footer *, main, footer").forEach((el) => {
        if (el.closest(SKIP)) return;
        const cs = getComputedStyle(el);
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) return;
        const side = (w: string, style: string, color: string) =>
            parseFloat(w) > 0 && style !== "none" && style !== "hidden" && !/rgba\([^)]*,\s*0\)|transparent/.test(color);
        if (side(cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor)) push(rules, { left: b.left, top: b.top, width: b.width, height: 1 }, el);
        if (side(cs.borderBottomWidth, cs.borderBottomStyle, cs.borderBottomColor)) push(rules, { left: b.left, top: b.bottom - 1, width: b.width, height: 1 }, el);
        if (side(cs.borderLeftWidth, cs.borderLeftStyle, cs.borderLeftColor)) push(rules, { left: b.left, top: b.top, width: 1, height: b.height }, el);
        if (side(cs.borderRightWidth, cs.borderRightStyle, cs.borderRightColor)) push(rules, { left: b.right - 1, top: b.top, width: 1, height: b.height }, el);
    });

    return { W, H, text: new Float32Array(text), rules: new Float32Array(rules) };
}
