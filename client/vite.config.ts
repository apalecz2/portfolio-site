import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const SAVED = fileURLToPath(new URL('./src/topo/saved.json', import.meta.url))

type SavedFile = { published: string | null; presets: { name: string; params: Record<string, number>; savedAt?: string }[] }

function readSaved(): SavedFile {
  try {
    return JSON.parse(readFileSync(SAVED, 'utf8'))
  } catch {
    return { published: null, presets: [] }
  }
}

function isSavedFile(v: unknown): v is SavedFile {
  const f = v as SavedFile
  return !!f && (f.published === null || typeof f.published === 'string') && Array.isArray(f.presets) &&
    f.presets.every((p) => p && typeof p.name === 'string' && p.params && typeof p.params === 'object')
}

/**
 * Topography presets. The tuner (dev only) reads and writes src/topo/saved.json through
 * /__topo/saved; every build gets just the published preset's values via
 * `virtual:topo-published`, so the bundle carries one set of numbers and no tuner.
 */
function topoPresets(): Plugin {
  const id = 'virtual:topo-published'
  const resolved = '\0' + id
  return {
    name: 'topo-presets',
    resolveId: (source) => (source === id ? resolved : null),
    load(module) {
      if (module !== resolved) return null
      // Deliberately not watched: saving from the tuner shouldn't hot-reload the page mid-tuning.
      // The endpoint invalidates this module instead, so the next full load picks the change up.
      const f = readSaved()
      const p = f.presets.find((x) => x.name === f.published)
      return `export default ${JSON.stringify(p?.params ?? null)};`
    },
    configureServer(server) {
      const invalidate = () => {
        const m = server.moduleGraph.getModuleById(resolved)
        if (m) server.moduleGraph.invalidateModule(m)
      }
      // Edits to the file by hand (or git) apply on the next page load, without a hot reload.
      server.watcher.add(SAVED)
      server.watcher.on('change', (file) => {
        if (file.replace(/\\/g, '/') === SAVED.replace(/\\/g, '/')) invalidate()
      })
      server.middlewares.use('/__topo/saved', (req, res) => {
        if (req.method === 'GET') {
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify(readSaved()))
          return
        }
        if (req.method === 'POST') {
          let body = ''
          req.on('data', (c) => (body += c))
          req.on('end', () => {
            try {
              const f = JSON.parse(body)
              if (!isSavedFile(f)) throw new Error('bad preset file')
              writeFileSync(SAVED, JSON.stringify(f, null, 4) + '\n')
              invalidate()
              res.end('ok')
            } catch (e) {
              res.statusCode = 400
              res.end(String(e))
            }
          })
          return
        }
        res.statusCode = 405
        res.end()
      })
    },
  }
}

/**
 * Dev only: applies the palette picker's cached colours before first paint. Builds leave it out,
 * so production always shows the default palette from index.css.
 */
function devPalettePreload(): Plugin {
  return {
    name: 'dev-palette-preload',
    apply: 'serve',
    transformIndexHtml: () => [
      {
        tag: 'script',
        injectTo: 'head',
        // Colour combination chosen in the palette picker (src/palette/theme.ts caches its CSS here).
        children: `(function () {
  var css = localStorage.paletteCss;
  if (!css) return;
  var style = document.createElement("style");
  style.id = "palette-theme";
  style.textContent = css;
  document.head.appendChild(style);
})();`,
      },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), topoPresets(), devPalettePreload()],
})
