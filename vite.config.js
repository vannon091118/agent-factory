import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const ROOT = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ command }) => {
  if (command === 'build') {
    process.env.NODE_ENV = 'production'
  }
  return {
    plugins: [react()],
    publicDir: false,
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    oxc: {
      jsx: {
        development: false,
      },
    },
    resolve: {
      alias: [
        { find: '/ui/domain.js', replacement: path.resolve(ROOT, 'factory/shared/domain.mjs') },
        { find: '/ui/release-domain.js', replacement: path.resolve(ROOT, 'factory/lib/domain/release.mjs') },
        { find: '/ui/weights.js', replacement: path.resolve(ROOT, 'factory/lib/weighting.mjs') },
        { find: '/ui/guild-icons.js', replacement: path.resolve(ROOT, 'factory/shared/guild-icons.mjs') },
        { find: /^\/ui\/(.+)$/, replacement: path.resolve(ROOT, 'factory/ui') + '/$1' },
      ],
    },
    build: {
      outDir: path.resolve(ROOT, 'factory/ui-dist'),
      emptyOutDir: true,
      cssCodeSplit: false,
      minify: true,
      sourcemap: false,
      lib: {
        entry: path.resolve(ROOT, 'factory/web/main.jsx'),
        formats: ['es'],
        fileName: () => 'l4-app.js',
      },
      rollupOptions: {
        output: {
          entryFileNames: 'l4-app.js',
          chunkFileNames: 'l4-chunk-[hash].js',
          assetFileNames: (assetInfo) =>
            assetInfo.name && assetInfo.name.endsWith('.css')
              ? 'l4-app.css'
              : 'l4-asset-[name][extname]',
        },
      },
    },
  }
})
