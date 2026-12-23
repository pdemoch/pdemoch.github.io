# Portrait transformation assets

The photographic reveal uses two aligned, transparent WebP layers of identical dimensions (919 × 919):

- `portrait.webp`: casual portrait, base layer.
- `astronaut.webp`: reflective closed-visor suit, top layer.

Keep both files in this directory with the specified names. `portrait-reveal.js` activates the complementary alpha-mask compositor and irregular luminous dissolution when both assets are available; otherwise the vector helmet remains visible.

The image files are not included in this commit.
