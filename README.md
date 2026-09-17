# Afrizal Rizky — Portfolio

An interactive English-language portfolio for Mohammad Afrizal Rizky Setyawan. The visual direction combines Japanese editorial layout, manga print texture, restrained motion, and original geometric artwork without reusing copyrighted anime characters or logos.

## Stack

- React 19 + TypeScript
- Vite 8
- Motion for route and scroll-aware transitions
- Lucide React for interface icons
- React Router for the project archive and case-study routes
- Local H.264 background loop with a lightweight WebP poster

## Local development

```bash
npm install
npm run dev
```

Production check:

```bash
npm run build
npm run preview
```

## Content model

Portfolio facts and project case studies live in `src/data/portfolio.ts`. Professional and project claims are limited to evidence found in the supplied CV and public GitHub repositories.

## Accessibility and performance

- Background video is muted, inline, pausable, and only 10 seconds long.
- `prefers-reduced-motion` disables non-essential motion and video playback.
- The video has a preloaded WebP poster and a no-video visual fallback.
- Navigation, filters, search, project routes, and theme controls are keyboard accessible.
