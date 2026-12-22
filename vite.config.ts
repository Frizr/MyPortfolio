import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Production ships Apartment 047 as the whole site. The dev server keeps the repo root,
// so the apartment stays at /after-hours/ and the previous React site at /.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  ...(command === 'build' && { root: 'after-hours', publicDir: false }),
  build: {
    outDir: command === 'build' ? '../dist' : 'dist',
    emptyOutDir: true,
    target: 'es2022',
    cssCodeSplit: true,
  },
}))
