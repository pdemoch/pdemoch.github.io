# Philipe Democh — Engineering intelligence
Four photographic chapters: Origin, Nexus, Forja, and the Explorer.

## Structure
- `index.html`: bilingual content and static image fallbacks.
- `styles/base.css`: tokens, controls and navigation.
- `styles/chapters.css`: responsive chapter layouts and contrast.
- `styles/effects.css`: text entrance and canvas presentation.
- `scripts/app.js`: central chapter, language and motion controller; preloads only the current and next chapter.
- `scripts/photo-reconstruction.js`: shared image-derived WebGL flow for four backgrounds, initialized on demand and released after leaving a chapter.
- `scripts/cursor-trail.js`: flexible comet, active only during movement.
- `scripts/portrait-reveal.js`: complementary image masks and luminous dissolution, initialized in About.
- `assets/portrait.webp`, `assets/astronaut.webp`: existing aligned transparent layers.

No build step or third-party JavaScript dependencies. Serve the root with a static HTTP server. Production branch: `Pyhon`. Use `?debug=1` for photographic renderer status.

## Imagery
- Cosmic Cliffs, Tarantula Nebula and Pillars of Creation: NASA/ESA/CSA/STScI, original credits on each chapter.
- Milky Way panorama: [ESO/S. Brunier, eso0932a](https://www.eso.org/public/images/eso0932a/), 1920×1200 wallpaper variant.
- Astronaut and portrait: existing artistic assets.

Photographic backgrounds are fetched from official external hosts; WebGL pixel access requires CORS. Static photographs remain the fallback. The animated matter is an artistic simulation, not astronomical time-lapse. Reduced-motion and pause preferences stop animation. Direct links, wheel, keyboard and touch navigation are retained.

## Cosmic Passage
A temporary Canvas 2D star-flight covers navigation for approximately 1.5 seconds. Static photographs decode during the flight with a bounded wait. The outgoing WebGL frame freezes; no new texture generation, GPU setup or astronaut initialization runs during the passage. After landing the destination photograph is immediately visible, and the image-derived renderer initializes in short cooperative CPU slices and fades in. Old GPU resources are released after the passage. Star strokes are batched and resolution capped. Reduced-motion and paused effects skip flight. Repeated navigation is locked during the passage.
