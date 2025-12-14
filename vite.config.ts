import { defineConfig } from 'vite';
import path from 'node:path';

type Target = 'background' | 'content' | 'hook' | 'inject';

const target = (process.env.TARGET as Target | undefined) ?? 'content';

const entryByTarget: Record<Target, string> = {
  background: 'src/background/index.ts',
  content: 'src/content/index.ts',
  hook: 'src/inject/react-scan.ts',
  inject: 'src/inject/index.ts'
};

const fileNameByTarget: Record<Target, string> = {
  background: 'src/background/index.js',
  content: 'src/content/index.js',
  hook: 'src/inject/react-scan.js',
  inject: 'src/inject/index.js'
};

const emptyOutDir = target === 'background';

export default defineConfig({
  publicDir: 'public',
  build: {
    target: 'es2019',
    sourcemap: false,
    assetsDir: '',
    outDir: 'dist',
    emptyOutDir,
    lib: {
      entry: path.resolve(__dirname, entryByTarget[target]),
      formats: ['iife'],
      name: 'ReactScanExtension',
      fileName: () => fileNameByTarget[target]
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true
      }
    }
  },
  define: {
    'process.env.NODE_ENV': '"production"'
  }
});
