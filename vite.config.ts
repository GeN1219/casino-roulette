import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
// base: './' により GitHub Pages のサブパス配信でも相対パスで動作する。
export default defineConfig({
  base: './',
  plugins: [react()],
});
