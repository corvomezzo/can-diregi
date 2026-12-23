import { defineConfig } from 'vite'
export default defineConfig({ base: './', build: { cssMinify: false, target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 }, server: { fs: { strict: false } } })
