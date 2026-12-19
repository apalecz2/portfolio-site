import { buildTopo, type TopoInput } from "./terrain";

/** Builds the page's topography off the main thread. */
self.onmessage = (e: MessageEvent<{ input: TopoInput }>) => {
    const out = buildTopo(e.data.input);
    (self as unknown as Worker).postMessage({ out }, out.field ? [out.field.data.buffer] : []);
};
