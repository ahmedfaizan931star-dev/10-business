# Template content and image manifest

`templates.json` contains 100 fictional demonstration brands: five concepts in each of 20 categories, with 20 assigned implementations per technology (HTML, React, Vue, Svelte, Astro). `categories.json` lists the category IDs and display names.

Each record includes its stable ID and slug, brand copy, category/layout/variant, stack, color palette, typography style, tags, a local photograph and credit, three features, three numbered principles, a fictional testimonial, and three example offerings. The `products` and `items` fields intentionally expose the same offering data so renderers can use the term appropriate to their layout.

All prices, names, offerings, schedules, and testimonials are illustrative. `demoNotice` supplies the required demonstration context. The data does not describe operating businesses or measured customer outcomes.

## Updating content

Edit the concepts and category defaults in `build-catalog.py`, then run:

```sh
python data/build-catalog.py
```

The generator verifies 100 unique slugs and an even stack distribution. When `images.json` exists, it preserves the verified image descriptions and photographer credits.

## Image provenance

`images.json` records 20 specifically selected Unsplash assets, their source pages and photographers, the applicable license, download URL, dimensions, byte size, and SHA-256 hash. The checked-in photographs are optimized JPEGs at 1200 × 900 pixels. Routine site builds use those local files.

To download those same source images again, install Pillow and run `python data/prepare-images.py`. This is an optional maintenance command; it is not part of the application build. Full human-readable credits are in `docs/image-credits.md`.
