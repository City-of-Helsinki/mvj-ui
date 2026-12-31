import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import commonjs from 'vite-plugin-commonjs';
import path from 'path';
import { fileURLToPath } from 'url';
import postcssUrl from 'postcss-url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    commonjs(),
  ],
  build: {
    target: 'baseline-widely-available',
    rolldownOptions: {
      input: {
        leasing: path.resolve(__dirname, 'apps/leasing/index.html'),
        landuse: path.resolve(__dirname, 'apps/landuse/index.html'),
      },
      output: {
        format: 'es',
      },
    },
  },
  css: {
    // Foundation emits an invalid IE-only media query (min-width: 0\0).
    // Remove recovery when Foundation no longer emits it; Vite 8 otherwise fails CSS minification.
    lightningcss: {
      errorRecovery: true,
    },
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
        quietDeps: true
      }
    },
    postcss: {
      plugins: [
        postcssUrl({
          url: (asset) => {
            if (asset.relativePath && asset.relativePath.startsWith('images/')) {
              return `/assets/${asset.url}`;
            }
            return asset.url;
          }
        }),
      ]
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '/src'),
  },},
  define: {
    'global': {},
  },
  optimizeDeps: {
    rolldownOptions: {
      moduleTypes: {
        '.js': 'jsx',
      },
    },
  },
  server: {
    port: 3000,
    sourcemap: true,
  },
})
