import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    allowedHosts: ['cartoon-sedan-unrelated.ngrok-free.dev'],
  },
  preview: {
    allowedHosts: ['cartoon-sedan-unrelated.ngrok-free.dev'],
  },
  optimizeDeps: {
    // Exclude MediaPipe WASM wrapper from pre-bundling issues if needed
    exclude: [],
  },
});
