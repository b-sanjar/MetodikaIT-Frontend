import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const VERSION = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || Date.now().toString(36)

/** Emits /sw.js from pwa/sw.js with this build's version and the files to keep on the device. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((name) => /\.(js|css|woff2|webp|png|svg)$/.test(name))
      const files = readdirSync('public', { recursive: true, encoding: 'utf8' })
        .map((name) => name.replaceAll('\\', '/'))
        // Screenshots are only for the install window.
        .filter((name) => /\.(png|webmanifest)$/.test(name) || name === 'logo-ilmkon.webp')
      const fontCss = readFileSync('index.html', 'utf8').match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)?.[0] ?? ''
      const source = readFileSync('pwa/sw.js', 'utf8')
        .replace('__VERSION__', VERSION)
        .replace('__FONT_CSS__', fontCss)
        .replace('__FILES__', JSON.stringify([...built, ...files].map((name) => `/${name}`)))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router-dom')) {
            return 'vendor-react'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons'
          }
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
})
