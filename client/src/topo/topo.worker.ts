import { buildTopo, type TopoInput } from "./terrain";

/** Builds the page's topography off the main thread. */
self.onmessage = (e: MessageEvent<{ seq: number; input: TopoInput }>) => {
    const out = buildTopo(e.data.input);
    (self as unknown as Worker).postMessage({ seq: e.data.seq, out });
};
