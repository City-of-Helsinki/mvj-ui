import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import commonjs from 'vite-plugin-commonjs';
import path from 'path';
import { fileURLToPath } from 'url';
import postcssUrl from 'postcss-url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, '../..');

export default defineConfig({
  root: __dirname,
  plugins: [
    react(),
    commonjs(),
  ],
  build: {
    target: 'baseline-widely-available',
    outDir: path.resolve(workspaceRoot, 'dist'),
    emptyOutDir: false,
    rolldownOptions: {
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
        quietDeps: true,
      },
    },
    postcss: {
      plugins: [
        postcssUrl({
          url: (asset) => {
            if (asset.relativePath && asset.relativePath.startsWith('images/')) {
              return `/assets/${asset.url}`;
            }
            return asset.url;
          },
        }),
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(workspaceRoot, 'shared'),
    },
  },
  define: {
    global: {},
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
  test: {
    globals: true,
    environment: 'jsdom',
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(workspaceRoot, 'shared'),
    },
  },
});
