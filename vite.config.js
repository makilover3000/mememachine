import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    // This project typically lives in a OneDrive-synced folder. OneDrive
    // re-touches files as it syncs them, which made Vite hot-reload components
    // mid-round — the game state survived (it lives in Zustand) but the panels
    // visibly flickered/re-loaded. Disabling HMR stops any auto reload/refresh:
    // the running game is never disturbed by a phantom file change. Trade-off:
    // after editing code you must refresh the browser yourself. For live code
    // iteration you can flip this back to true; for a stable workshop build you
    // can also serve the production bundle with `npm run build && npm run
    // preview`. Production/Vercel has no dev server, so it's never affected.
    hmr: false,
    watch: {
      ignored: ['**/.git/**', '**/dist/**', '**/.claude/**', '**/public/**'],
    },
  },
});
