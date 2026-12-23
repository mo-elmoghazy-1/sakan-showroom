# SAKAN — Interactive furniture showroom (concept build)

> **Dec 22 update — photo showroom (no 3D).** The visitor site no longer uses real-time 3D. Each room is a real
> photograph with product hotspots (`src/data/seed/showroom.ts`, edit in Admin > Showroom), animated with a slow
> camera drift, a push-through transition between rooms and a zoom onto the piece that is opened, with an exact return.
> The previous three.js apartment is kept in `extras/3d/` (not part of the build).
>
> **Sample photos:** all images in `public/photos/` are freely licensed Unsplash photos (Unsplash License), used only
> until the showroom's own photos arrive. Room sources: lounge wWdPUbK1Qd0, living yxO8YG082v8, dining ycfQwGfN5h4,
> bedroom u-RIsXlI8Q8, office N-nT0x1N3qo (unsplash.com/photos/<id>). Product images are crops of those room photos.
>
> **Size/speed (gzip, headless Chrome; phone = 4 Mbps, 100 ms, 4x slower CPU):** single-file page 1.83 MB → 0.48 MB
> (gzip 389 KB → 160 KB); showroom ready 6.2 s → 0.2 s on desktop and 10.7 s → 0.7 s on the phone profile;
> JavaScript work 11.5 s → 0.25 s; memory 32 MB → 10 MB.

An interactive, cinematic apartment where visitors walk room to room, tap a sofa or a table,
get close to it, see its real price, colours and materials, and add it to **My Collection** —
plus a full catalogue, checkout, order tracking and an admin dashboard with a showroom editor.

`SAKAN · سَكَن` is a placeholder brand. Change it in **Admin › Settings**.
All products, prices and pictures are **sample data** (marked "Sample product" on the site).

## Rendering strategy (hybrid)
| Mode | When | What |
|---|---|---|
| Full 3D (Three.js) | desktops and capable phones | real-time apartment, click-to-walk, camera approach, live colour change |
| Light mode | weak GPUs, low memory, no WebGL, or the visitor's choice | stills rendered from the same 3D scene (landscape + portrait), same hotspots, cinematic cross-dissolves and zoom-to-product |

Device tier is detected on load (`src/three/quality.ts`): `high` = shadows + full resolution, `mid` = no shadow maps + capped resolution,
`low` = light mode. Rooms are built on demand (current room + neighbours first, the rest in idle time); textures are small greyscale maps
tinted per material; the renderer draws only when something changes and stops when the tab is hidden or the stage is off-screen.

## Structure
```
src/
  data/        types.ts · source.ts (DataSource interface) · local.ts (demo backend) · supabase.ts (production backend)
               seed/catalog.ts (sample products) · seed/showroom.ts (the apartment as data) · seed/site.ts · seed/lite-manifest.json
  three/       engine.ts (ShowroomEngine: renderer, CameraController, hotspots, picking) · architecture.ts · materials.ts
               furniture/builders.ts (procedural furniture models) · quality.ts
  store/       data.ts (catalogue state) · ui.ts (cart, favourites, compare, language, exploration session)
  ui/components ShowroomViewer · LiteViewer · ProductDetailsPanel · ProductGallery · Chrome (LuxuryHeader, CollectionDrawer, Toast) · bits
  ui/pages     Home (CinematicHero + scroll story) · Showroom (HUD, RoomNavigator) · Catalog · Shop (PDP, cart, checkout, orders, about, contact)
               admin/ (Overview, Products + Shopify CSV import, Orders, Customers, Showroom editor, Content, Settings)
supabase/      migrations (tables + RLS) · functions (create-order, find-orders, update-order)
scripts/       render-assets.mjs (product images + light-mode stills from the 3D models) · e2e.mjs (functional test) · app-shot.mjs
```

## Routes (hash routes, because the site runs as static files)
`#home` `#showroom` `#showroom-<room>` `#collections` `#category-<slug>` `#product-<slug>` `#search` `#favorites` `#cart` `#checkout` `#about` `#contact` `#orders` `#admin` `#admin-<section>`

## Run
```
npm install
npm run dev          # http://localhost:5173
npm run build        # static site in dist/
npx vite & npm run renders   # re-render product images and light-mode stills (needs the dev server)
node scripts/e2e.mjs http://localhost:5173/   # 22 functional checks in headless Chrome
```

## Demo mode vs production
Without Supabase keys the site runs in **demo mode**: data lives in the visitor's browser (localStorage + IndexedDB for uploaded
images). Orders are validated and re-priced the same way the server function does, but nothing leaves the device and the admin sign-in
(`demo@showroom.local` / `showroom`) is a demo gate, **not security**.

### To go live
1. Create a Supabase project. Run `supabase/migrations/*.sql`.
2. Create the owner account in Auth, then `insert into profiles (id, email, role) values ('<auth user id>', '<email>', 'owner');`
3. Load categories/products (Admin › Products › Import Shopify CSV works against Supabase too) and the three `site_docs`
   (`showroom`, `content`, `settings` — the seed files in `src/data/seed/` are the starting JSON).
4. `supabase functions deploy create-order find-orders update-order` and set secrets `SUPABASE_SERVICE_ROLE_KEY`, `SITE_ORIGIN`.
5. Put `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`, `npm run build`, host `dist/` (Vercel, Netlify, Cloudflare Pages).
6. Online payment: choose a gateway (Paymob, Fawry, Kashier or Stripe), add its keys as function secrets and a `create-payment`
   function. Until then the site offers cash on delivery and bank transfer only and never simulates a payment.

Status: the Supabase layer is written to this contract but has **not** been run against a live project (no credentials were available).
Test it end-to-end before launch.

## What the client needs to provide
- Brand name, logo, colours (if different), phone/WhatsApp/email/address, delivery fees and areas, warranty text.
- Products: the Shopify export (Products › Export › CSV) — names, descriptions, prices, variants, stock and images come in automatically.
- Photos: white-background shots (catalogue) and in-room shots (lifestyle). For pieces without photos, the 3D model renders are a stand-in.
- Which of his pieces should stand in the virtual apartment (the editor maps any product to any spot).
- Payment gateway account if he wants online payment; a Supabase (or similar) account for the live backend; a domain.
