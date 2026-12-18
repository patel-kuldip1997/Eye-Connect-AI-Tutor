import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

const useHttps = process.env.VITE_HTTPS === 'true' || process.env.VITE_HTTPS === '1';

const plugins: PluginOption[] = [react(), tailwindcss()];
if (useHttps) {
  plugins.push(basicSsl());
}

export default defineConfig({
  plugins,
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
