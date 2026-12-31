import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Ask for the 3D code and its files with the page instead of one after the other.
const early: Plugin = {
  name: 'early',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const links = Object.values(bundle ?? {}).flatMap((file) => {
        if (file.type === 'chunk') return file.name === 'camera' ? [`<link rel="modulepreload" crossorigin href="/${file.fileName}">`] : []
        const as = /(concrete|fabric|sofa)[^/]*\.webp$/.test(file.fileName) ? 'image' : /\.glb$/.test(file.fileName) ? 'fetch' : ''
        return as ? [`<link rel="preload" as="${as}" crossorigin href="/${file.fileName}">`] : []
      })
      // Link previews in chat apps and social feeds only accept a full address.
      return html.replace('<!-- apartment -->', links.join('\n')).replace('"og:image" content="', '$&https://frizalrisk.vercel.app')
    },
  },
}

// Production ships Apartment 047 as the whole site. The dev server keeps the repo root,
// so the apartment stays at /after-hours/ and the previous React site at /.
export default defineConfig(({ command }) => ({
  plugins: [react(), early],
  ...(command === 'build' && { root: 'after-hours', publicDir: false }),
  build: {
    outDir: command === 'build' ? '../dist' : 'dist',
    emptyOutDir: true,
    target: 'es2022',
    cssCodeSplit: true,
  },
}))
