import { defineConfig } from 'vite';
export default defineConfig(({mode})=>({
  build: {
    chunkSizeWarningLimit: 625,
    rollupOptions: {
      output: mode==='offline' ? { inlineDynamicImports:true } : { manualChunks: { three: ['three'] } },
    },
  },
}));
