# Verse Collection Prototype — Handover for Codex

## 1. Project Overview
A clickable web prototype consolidating **verse.works My Collection** (listings and inventory management) and **gallery.verse.works** (public presentation view) into one Verse collector profile, with **Visitor** and **Owner** views.

- **Live prototype:** https://jamiegourlay5.github.io/verse-collection-prototype/
- **Hosting repo (GitHub Pages):** https://github.com/jamiegourlay5/verse-collection-prototype (`gh-pages` branch, currently static build only — Round 37, commit `952fb390731f`, assets `index-BU19rcVR.js` and `index-DxhXcebc.css`)
- **Demo data:** Static snapshot of Jamie Gourlay's public Verse collection (1,389 works fetched from `https://api.verse.works/query` on 9 December 2026). All state changes (hiding, reordering, listing, customisation) are browser-local only.

## 2. Tech Stack & Commands
- **Stack:** Vite 7, React 19, TypeScript 5.9, Tailwind CSS 4
- **Install & run:**
  ```bash
  npm install
  npm run dev       # local dev server (default http://localhost:5173)
  npm run build     # runs tsc --noEmit && vite build -> dist/
  npm run preview   # preview built dist/
  ```
- **Owner mode for testing:** Set `asOwner: true` in `localStorage` under key `verse-collection-prototype-v4`. A fresh visit loads as Visitor.
- **Deploying to GitHub Pages:** Publish the contents of `dist/` (plus `.nojekyll`) to the `gh-pages` branch of `jamiegourlay5/verse-collection-prototype` without force-pushing. GitHub Pages has `cache-control: max-age=600`, so verify with a cache-busting query param that the live HTML serves the new `assets/index-*.js` and `assets/index-*.css` hashes before reporting a release as live.

## 3. Repository Structure
- `src/App.tsx`, `src/main.tsx`, `src/index.css` — entry point and base styles
- `src/store.tsx` — client state and `localStorage` persistence (`verse-collection-prototype-v4`)
- `src/model.ts`, `src/types.ts`, `src/format.ts`, `src/images.tsx` — data model, helpers, image handling
- `src/components/Gallery.tsx` — Gallery tab (`.gallery-frame` full-bleed artist sections, Thumbnails, Contact sheet, artist click-through view)
- `src/components/AllWorks.tsx` — Artworks tab
- `src/components/Chrome.tsx`, `src/components/VerseChrome.tsx` — site header, sticky `Jamie` bar, tabs, view icons, Verse-style filters and Activity page
- `src/components/Sidebar.tsx` — Customise panel
- `src/components/Manage.tsx` — owner inventory and listing controls
- `src/data/collection.json`, `src/data/bios.json` — collection snapshot and artist bios
- `public/fonts/` — `kings-caslon.woff2`, `kings-caslon-italic.woff2`, `work-sans.woff2`
- `public/cutouts/` — local cutout assets

## 4. Locked-In Product & Design Decisions
Do not regress any of the following without explicit instruction from Jamie:

### Navigation & Views
- **Tabs:** `Gallery`, `Artworks`, `Activity`. Do not reintroduce a `Listings` tab or a `Manage` tab.
- **Gallery view icons (keep order):** Gallery (Lucide `rows-3`), Thumbnails, Contact sheet. Selected `#060606`, unselected `#636363`.
- **Gallery sort:** None — Gallery always shows Featured order.
- **Mobile header behaviour:** View icons start on the `Gallery / Artworks / Activity` row and move up to align with the pinned `Jamie` username as the tabs fold away on scroll.
- **Artworks mobile toolbar:** `Sort` and `Filter` sit on their own row under the tabs (left-aligned), with search on the right. Keep `Sort` and `Filter` separate.

### Typography
- **Kings Caslon** for serif artist names everywhere: Gallery (~40px desktop closed, ~28px mobile), Thumbnails, Contact sheet (slightly smaller), and the Customise panel list. EB Garamond was dropped — never reintroduce it.
- **Exception:** Artworks grid captions match the real Verse site: **Work Sans**, `12px`, weight `500`.

### Layout, Colours & Responsive Details
- **Alternating grey sections:** `#E9E9E9` on desktop, `#F3F3F3` on mobile.
- **Sticky `Jamie` bar:** Takes the grey background (`#E9E9E9` desktop / `#F3F3F3` mobile) when a grey section is behind it, and white over white sections.
- **Desktop Gallery details column:** Centred horizontally between the right edge of the artwork and the right edge of the viewport on every artist section, both with Customise closed and open. When Customise opens, the artwork and details scale smoothly without cramming.
- **Customise open shift:** Username and tabs shift right to sit ~24px clear of the 320px Customise panel.
- **Customise panel:** Styled to match `gallery.verse.works` (Work Sans labels, spacing, colours), with 6-dot drag handles to reorder and eye icons to hide artists/works.
- **Owner control:** Logged-in owner sees a circular grey pencil button (`48px`, `#E4E4E4`, `22px` icon, light drop shadow) at bottom-left. Logged-out visitor sees no pencil and no Visitor preview toggle.
- **Mobile owner bottom strip:** The bottom area around the pencil matches the background colour of the gallery section meeting it (no white band cutting off grey sections), and captions stay clear of the pencil.

### Inventory, Hiding & Reordering Model
- **One inventory, two independent flags:** Every owned work starts visible in the gallery; hiding hides exceptions (an artwork, series, or whole artist) from **visitors**, not from the owner.
- **Visitors** do not see a Hidden filter or listings view; they see unhidden works and can sort by lowest list price.
- **Owner Listed view** includes hidden works that are listed for sale.
- **Hover listing panel:** Hovering an artwork brings down a light grey panel over the artist name and title with "List for sale" and a price input.
- **Artist click-through reordering:** Works can only be reordered within their own series. Trying to reorder across series must show `"Works can only be reordered within that series."` Series order is changed in the Customise sidebar.
- **Filters & Activity:** Match the real `verse.works` filters (including Blockchain: Ethereum and Tezos) and Activity page design.

## 5. Working Preferences & Guardrails
- **Language:** British English (`en-GB`).
- **Local verification before publishing:** Verify every change locally (desktop `1440×900` and mobile `390×844`, owner and visitor views) before pushing to `gh-pages`. Avoid unnecessary CI runs when work can be verified locally.
- **Always include the live link** (`https://jamiegourlay5.github.io/verse-collection-prototype/`) in updates, and only share an update once the live site is confirmed to serve the new build.
- **Never touch live Verse accounts:** Do not make real listing, withdraw, or price changes on live Verse accounts.
- **Parked scope:** Mirroring the **Verse Collect** iOS app (`https://apps.apple.com/us/app/verse-collect/id1622215696`) is explicitly parked until web gallery functionality is nailed.
