import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFileSync } from 'node:fs';

// Schriftzug für den Splash als Pfade einsetzen (erscheint ohne Webschrift sofort)
const wordmark = { name: 'wb-wordmark', transformIndexHtml: (html: string) => html.replace('<!--wordmark-->', readFileSync(new URL('./src/wordmark.svg', import.meta.url), 'utf8').trim()) };

const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

// SharedArrayBuffer (LibreOffice, Tesseract) braucht Cross-Origin-Isolation – auch im Entwicklungsserver.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export default defineConfig({
  plugins: [svelte(), wordmark],
  define: { __APP_VERSION__: JSON.stringify(version) },
  clearScreen: false,
  server: { port: 5173, strictPort: true, headers: isolation },
  preview: { port: 4173, headers: isolation },
  worker: { format: 'es' },
  build: {
    // macOS ab 26 (Safari 26); safari18 deckt das WebKitGTK aktueller Linux-Systeme mit ab
    target: ['safari18', 'chrome125', 'edge125', 'firefox128'],
    chunkSizeWarningLimit: 6000,
    sourcemap: false,
    reportCompressedSize: false,
    rollupOptions: process.env.WB_TEST ? { input: { main: 'index.html', engines: 'test/engines.html' } } : undefined,
  },
  optimizeDeps: {
    exclude: ['@bentopdf/pymupdf-wasm', '@bentopdf/gs-wasm', '@matbee/libreoffice-converter'],
  },
});
