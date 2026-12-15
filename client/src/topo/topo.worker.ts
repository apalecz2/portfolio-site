import { buildTopo, type TopoInput } from "./terrain";

/** Builds the page's topography off the main thread. */
self.onmessage = (e: MessageEvent<{ input: TopoInput }>) => {
    (self as unknown as Worker).postMessage({ out: buildTopo(e.data.input) });
};
