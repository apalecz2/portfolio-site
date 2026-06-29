const ANCHOR_PATH =
    "M24 0.757355L47.2426 24L24 47.2426L0.757355 24L24 0.757355ZM21 35.7574V12.2426L9.24264 24L21 35.7574Z";

const INK = "#16202E";
const PAPER = "#F3F1EA";

function faviconHref(systemDark: boolean): string {
    const fill = systemDark ? PAPER : INK;
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">` +
        `<path fill-rule="evenodd" clip-rule="evenodd" fill="${fill}" d="${ANCHOR_PATH}"/>` +
        `</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Replace the SVG favicon link with one coloured for the given system theme.
 *  We recreate the node (rather than only setting href) because some browsers
 *  won't repaint the tab icon on an in-place href change. */
function paintFavicon(systemDark: boolean): void {
    document.querySelectorAll('link[rel~="icon"][type="image/svg+xml"]').forEach((n) => n.remove());
    const link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.href = faviconHref(systemDark);
    document.head.appendChild(link);
}

/** Keep the favicon contrasting with the OS / browser theme for the life of
 *  the page. Returns a teardown that removes the listener. */
export function syncFaviconToSystemTheme(): () => void {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => paintFavicon(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
}
