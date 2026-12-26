# Verse collection prototype

A clickable prototype of one Verse product for a collector. Jamie Gourlay’s public collection is the demo: 1,389 works fetched from the public Verse API on 9 December 2026.

Nothing is live. Listing, gallery placement, offers, and curation are saved in this browser only.

## Product model

There is one inventory: every work the collector owns. For each work, two choices are independent:

- **In gallery** — shown in the public editorial gallery
- **Listed** — for sale at a price

Every owned work starts in the gallery. The owner hides exceptions: one work, a selection of works, a series, or a whole artist. Listing is separate and always needs a price.

Public views:

1. **Gallery** (the default) — one artist per screen, thumbnails, contact sheet, artist pages, and a lightbox. Artist bios show when the owner leaves that toggle on.
2. **Listings** — a secondary tab of works that have a price.

**View as owner** opens gallery customisation: title, subheading, bios, featured order, and, per artist, cover, the work on view, live view, background colour, bio, and series visibility. **Inventory** lists every work with status badges. Offers and activity stay in the owner view. Nothing is sent to Verse.

## Run

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`). `npm run build` typechecks and builds the static site. `npm run preview` serves that build.

The page is Jamie’s Verse profile. The address is `#/@jamie`. Tabs are Gallery, Listings, and Activity. The floating **Previewing** control switches between your profile and a visitor. **Customise gallery** and **Manage** appear on your profile.

A static build is in `prototype-build/verse-prototype-dist.zip`. Unzip it and serve the folder with any static host.

## Data

Works, images, prices, activity, and the two open offers come from `https://api.verse.works/query` for the public profile `Jamie` (`827bb475-a70c-4854-a09c-78240f4c045a`). Images load from Verse’s public image CDN. Default state puts every owned work in the gallery, and marks a work listed when the API returned a public ask for that edition (67 works). The opening featured order follows the artists shown first on gallery.verse.works, then recently collected.
