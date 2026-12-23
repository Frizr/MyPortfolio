# After Hours · Apartment 047

The portfolio of **Afrizal Rizky Setyawan**, a full-stack developer in Surabaya, Indonesia. It is a 3D apartment above a rainy neon city that you can walk into, look around and use.

**[Visit the apartment](https://frizalrisk.vercel.app/)** · [Go straight to the projects and CV](https://frizalrisk.vercel.app/#portfolio)

[![A neon-lit 3D apartment at night with signs for projects, profile and contact](after-hours/share.jpg)](https://frizalrisk.vercel.app/)

| Inside the room | At the desk |
| --- | --- |
| ![The living room, with a sofa, a desk and a rainy city behind the window](docs/apartment-room.jpg) | ![Two monitors on the desk showing the portfolio and the tech stack](docs/apartment-desk.jpg) |

## What you can do

- Click the apartment to walk in, then click the main monitor to read about my projects, experience and education.
- Preview or download my CV in English or Indonesian.
- Turn on the lamp, open the fridge or change the TV clip.
- Switch the whole site between English and Indonesian.

| Key | Action |
| --- | --- |
| `1` – `4` | Room, sofa, desk, window |
| `P` | Open the portfolio |
| `F` | Open the fridge |
| `R` | Reset the view |
| `Esc` | Go back |

Drag to turn and scroll or pinch to zoom. Phones and keyboards are supported.

## How it works

- **[Three.js](https://threejs.org/) and plain JavaScript**, built with Vite. The room, city and signs are modelled in code.
- **One room, few draw calls.** Hundreds of still objects are merged into a handful of meshes, and lamps that never move are stored in a 3D light map.
- **A real city behind the glass.** The skyline is a 3D model that only shows through the window, so it stays correct from every angle.
- **Rain made in the browser.** The sound is generated live and changes as you move from outside to the window.
- **It works without 3D too.** If WebGL is missing, the portfolio opens as a normal page. Reduced motion is respected.

## Run it locally

```bash
npm install
npm run dev
```

Open the address Vite prints and add `/after-hours/`. To check the production version:

```bash
npm run build
npm run preview
```

## Folders

- `after-hours/`: the site that is live now. Its [notes](after-hours/README.md) (in Indonesian) explain the scene in detail.
- `docs/`: references, skyline research and the floor plan.
- `src/` and `public/`: the previous React site, kept for reference and not published.

## Credits

Surface textures come from [Poly Haven](https://polyhaven.com/) (CC0). The loading screen and navigation were inspired by [Jesse's Ramen](https://www.jesse-zhou.com/). The short, muted TV clips belong to their respective owners.
