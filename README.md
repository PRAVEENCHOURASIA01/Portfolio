# Praveen Chourasia: AI Engineer Portfolio

**Live:** https://praveen007.vercel.app/

An interactive 3D portfolio for an AI engineer who builds LLM systems end to end: GPTs trained from scratch, production RAG, MCP servers for AI agents, and real-time edge AI.

![Preview](public/og-image.png)

## Features

- **Live 3D neural network hero** (Three.js + React Three Fiber, custom GLSL shaders). Nodes light up and move away from the cursor or finger, signals pulse along the links, and a click or tap sends a shockwave through the network. The sphere tilts toward the pointer and reacts to scrolling.
- **"Ask my portfolio" assistant**: a small BM25 retriever that runs in the browser over the portfolio content and shows ranked sources with scores. No API and no model. Open it with the floating button or `⌘K` / `Ctrl+K`.
- **Draggable 3D skill sphere** linked to skill categories (hover or tap a category to highlight its skills).
- **Project gallery**: filters (LLMs, RAG, Agents & MCP, Vision, Robotics, Tools), cards that tilt and follow the cursor with a spotlight, generated artwork for each project, and a details dialog with highlights and numbers.
- **Animated experience timeline** that fills in as you scroll, plus awards and certifications.
- **Contact form** that sends through Formspree when configured, and otherwise opens the visitor's mail app with the message filled in. Includes a copy-email button.
- Dark and light themes (dark by default, remembered between visits), an intro loader, a custom cursor on desktop, magnetic buttons, a scroll progress bar, scroll-spy navigation, and a full-screen mobile menu.

## Performance & accessibility

- The 3D scene is code-split and lazy-loaded, so the page renders before Three.js downloads.
- The scene stops rendering when the hero is off-screen.
- Phones get fewer particles, a lower pixel-ratio cap and no antialiasing.
- `prefers-reduced-motion` is respected: the 3D scene renders a still frame and CSS animations are turned off.
- Browsers without WebGL see a static SVG network instead of the 3D scene.
- The site uses semantic sections, a skip link, labelled controls, visible focus rings, `aria-live` chat output, and a `noscript` fallback.
- SEO: meta description, Open Graph and Twitter cards with a 1200×630 preview image, a canonical URL, JSON-LD `Person` data and `robots.txt`.

## Tech stack

React 19 · TypeScript · Vite · Three.js / @react-three/fiber · Framer Motion · Tailwind CSS v4 · react-icons · Fontsource (Space Grotesk, Inter, JetBrains Mono)

## Editing content

**All text, links, projects, skills and experience live in [`src/data/profile.ts`](src/data/profile.ts).** You don't need to touch any component to update the content.

| What | Where |
|---|---|
| Name, title, tagline, bio, stats | `profile`, `profile.about`, `profile.stats` |
| Email, phone, social links | `profile.contact`, `profile.social` |
| Projects (add, remove or reorder; `featured: true` adds a glowing border) | `profile.projects` |
| Skills (categories drive the sphere colours) | `profile.skills` |
| Experience and awards | `profile.experience`, `profile.achievements` |
| Resume PDF | `public/resume.pdf` |
| Profile photo | `public/praveenpic.jpeg` |
| Share image | `public/og-image.png` |

Search the code for `TODO` to find values that still need filling in.

### Making the contact form send email directly (optional)

1. Create a free form at [formspree.io](https://formspree.io) and copy its ID (the part after `/f/`).
2. Set `VITE_FORMSPREE_ID` to that ID: locally in `.env` (copy `.env.example`), and on Vercel under *Project → Settings → Environment Variables*.

Without it, the form opens the visitor's mail app with the message filled in.

## Run locally

Requires Node.js 20.19+ (or 22.12+).

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # type-check and build to dist/
npm run preview    # serve the production build
```

## Deploy

The site is a static Vite build, so any static host works.

- **Vercel** (current host): push to GitHub and Vercel rebuilds automatically. The framework preset is *Vite*, the build command is `npm run build`, and the output directory is `dist`.
- **Netlify**: same build command and publish directory, `dist`.
- **GitHub Pages**: build, then publish `dist/`. For a project page served under `/<repo>/`, set `base: "/<repo>/"` in `vite.config.ts`.

If the domain changes, update the canonical and `og:` URLs in `index.html`.

## Project structure

```
src/
  data/profile.ts          ← all content
  components/
    three/NeuralScene.tsx  ← 3D hero (shaders, interaction)
    Hero, About, Skills, Projects, Experience, Contact, Footer
    Navbar, ChatWidget, Loader, Cursor, ui.tsx
  lib/
    retriever.ts           ← in-browser BM25 for the chat
    hooks.ts               ← theme, media queries, WebGL detection
public/                    ← resume, photo, images, favicon, OG image
```
