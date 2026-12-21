import {localLogin} from './demo/localLogin.js';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(),localLogin()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    port: 5173,
    proxy: process.env.PLACEIQ_LOCAL_PORT ? {
      '/api': {target:'http://127.0.0.1:'+Number(process.env.PLACEIQ_LOCAL_PORT),changeOrigin:true}
    } : undefined,
    strictPort: !process.env.PLACEIQ_LOCAL_PORT,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.js'],
    env: {
      VITE_API_BASE_URL: 'http://localhost:4000/api',
    },
  },
});
