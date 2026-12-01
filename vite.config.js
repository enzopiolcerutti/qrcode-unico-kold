import { defineConfig } from 'vite';

// Publicado em https://enzopiolcerutti.github.io/qrcode-unico-kold/
export default defineConfig({
  base: '/qrcode-unico-kold/',
  build: {
    target: ['es2020', 'safari14', 'chrome87'],
  },
});
