import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const flightHome = {
  name: 'flight-home',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const match = req.url?.match(/^\/(\?.*)?$/);
      if (!match || !['GET', 'HEAD'].includes(req.method)) return next();
      res.writeHead(302, { Location: `./flight.html${match[1] ?? ''}` });
      res.end();
    });
  },
};

// Each page builds to one self-contained file: every ship, texture and font is inside it, so it opens without a server.
// A single file can only have one entry, so the flight page is a second pass: vite build --mode flight.
export default defineConfig(({ mode }) => ({ base: './', plugins: [flightHome, viteSingleFile()], build: { chunkSizeWarningLimit: 4000, ...(mode === 'flight' && { emptyOutDir: false, rollupOptions: { input: 'flight.html' } }) } }));
