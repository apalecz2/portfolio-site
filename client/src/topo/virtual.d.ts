/** The published preset from src/topo/saved.json, provided by the topo plugin in vite.config.ts. */
declare module "virtual:topo-published" {
    const params: Record<string, number> | null;
    export default params;
}
