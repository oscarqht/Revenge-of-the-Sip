import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Each page builds to one self-contained file: every ship, texture and font is inside it, so it opens without a server.
// A single file can only have one entry, so the flight page is a second pass: vite build --mode flight.
export default defineConfig(({ mode }) => ({ base: './', plugins: [viteSingleFile()], build: { chunkSizeWarningLimit: 4000, ...(mode === 'flight' && { emptyOutDir: false, rollupOptions: { input: 'flight.html' } }) } }));
