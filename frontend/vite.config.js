import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The app always calls /api on its own origin. In development Vite forwards it
// to the gateway; in production your web server (Nginx) must do the same.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:8080' } },
});
