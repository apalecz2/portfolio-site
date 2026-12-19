import type { CSSProperties } from "react";

/**
 * Marks an element to rise into place when its section scrolls into view (see FadeInSection and
 * the Motion section of index.css). `i` staggers it: each step is 80ms later.
 */
export const rv = (i = 0) => ({ "data-rv": "", style: { "--i": i } as CSSProperties });

/** Stagger index alone, for elements whose own effect (highlight, dash) keys off it. */
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
