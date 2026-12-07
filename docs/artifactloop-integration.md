# Use the collection in ArtifactLoop

The build writes `dist/manifest.json`, the gallery, 100 preview pages, 100 standalone source ZIPs, and a complete collection ZIP. The manifest is the entry point for displaying or importing templates in ArtifactLoop. This repository is a separate template collection; no private ArtifactLoop application code was accessed or modified for this integration guide.

The intended deployed manifest URL is:

```text
https://ahmedfaizan931star-dev.github.io/10-business/manifest.json
```

That endpoint becomes available after a successful GitHub Pages deployment. Check [Actions](https://github.com/ahmedfaizan931star-dev/10-business/actions) before treating it as a live service.

## Manifest shape

The manifest has a numeric version, a template count, and an array. Each entry includes the complete catalogue record plus three link fields. This is a shortened example; actual entries also include category labels, colors, features, example offerings, and photograph credits.

```json
{
  "version": 1,
  "count": 100,
  "templates": [
    {
      "id": 1,
      "slug": "folium-workspace",
      "name": "Folium Workspace",
      "category": "saas",
      "categoryLabel": "SaaS & Software",
      "stack": "HTML",
      "headline": "Room for your best work.",
      "image": "images/workspace.jpg",
      "previewUrl": "templates/folium-workspace/",
      "downloadUrl": "downloads/folium-workspace.zip",
      "sourceUrl": "https://github.com/ahmedfaizan931star-dev/10-business/tree/main/templates/folium-workspace",
      "demo": true
    }
  ]
}
```

The minimum link-consumer JSON schema is below. `additionalProperties` remains enabled because the full catalogue carries useful display and design metadata beyond these fields.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["version", "count", "templates"],
  "properties": {
    "version": { "const": 1 },
    "count": { "type": "integer", "minimum": 0 },
    "templates": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "slug", "name", "category", "stack", "previewUrl", "downloadUrl", "sourceUrl"],
        "properties": {
          "id": { "type": "integer", "minimum": 1 },
          "slug": { "type": "string", "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
          "name": { "type": "string", "minLength": 1 },
          "category": { "type": "string", "minLength": 1 },
          "stack": { "enum": ["HTML", "React", "Vue", "Svelte", "Astro"] },
          "previewUrl": { "type": "string", "minLength": 1 },
          "downloadUrl": { "type": "string", "minLength": 1 },
          "sourceUrl": { "type": "string", "format": "uri" }
        },
        "additionalProperties": true
      }
    }
  },
  "additionalProperties": true
}
```

Validate `count === templates.length` in application code and reject duplicate IDs or slugs when importing a catalogue.

## Resolve URLs against the deployment base

`previewUrl`, `downloadUrl`, and `image` are relative to the directory containing `manifest.json`. `sourceUrl` is an absolute GitHub URL. Always preserve the `/10-business/` base path and its trailing slash; resolving paths against the domain root would lose the project prefix.

```js
const manifestUrl = new URL(
  'https://ahmedfaizan931star-dev.github.io/10-business/manifest.json'
);
const BASE = new URL('./', manifestUrl);

const response = await fetch(manifestUrl);
if (!response.ok) throw new Error(`Catalogue request failed: ${response.status}`);
const manifest = await response.json();
if (manifest.version !== 1 || manifest.count !== manifest.templates?.length) {
  throw new Error('Unsupported or incomplete template catalogue');
}

const templates = manifest.templates.map((template) => ({
  ...template,
  previewUrl: new URL(template.previewUrl, BASE).href,
  downloadUrl: new URL(template.downloadUrl, BASE).href,
  sourceUrl: new URL(template.sourceUrl, BASE).href,
  image: new URL(template.image, BASE).href
}));
```

Use your server to fetch and cache the manifest if the target host's cross-origin response policy prevents a browser fetch. Validate the schema and restrict resolved preview/download URLs to the expected deployment origin before rendering links from an externally hosted catalogue. Render titles with normal text bindings, not raw HTML.

When hosting the build elsewhere, set `BASE` to that deployment directory. The build configuration currently lives in `scripts/lib.mjs`; update its `SITE` and `BASE` constants, rebuild, and rerun the checks when changing the published path. Keep the manifest and its referenced `templates/`, `downloads/`, and `images/` directories together.

## Embed a preview

Use the resolved `previewUrl` in a titled iframe. This static example preserves the preview's scripts and form demonstrations while keeping the embedded document isolated:

```html
<iframe
  src="https://ahmedfaizan931star-dev.github.io/10-business/templates/folium-workspace/"
  title="Preview Folium Workspace — HTML website template"
  loading="lazy"
  sandbox="allow-scripts allow-forms"
  referrerpolicy="no-referrer"
  style="width:100%;height:760px;border:1px solid #d9ddd5;border-radius:16px"
></iframe>
```

Some framework module-loading or browser-storage behavior may require an origin-preserving sandbox on a given host. Add `allow-same-origin` only for a trusted, reviewed preview origin, and preferably serve previews on a separate origin from the main ArtifactLoop application. Do not combine script execution and same-origin privileges for arbitrary uploaded templates. A normal “Open full preview” link is a useful fallback when embedding is restricted. See the [MDN iframe and sandbox reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox) for the browser permission model.

## Import a starter

Use `downloadUrl` to retrieve the individual ZIP. It contains the template's native source, package configuration where applicable, shared styling and demonstration interactions, its local photograph, code license, and image credits. Follow that ZIP's README for its own development and build commands. The GitHub `templates/<slug>/` directories are generated source projects within this collection and may refer to shared repository files; use the standalone ZIP for an isolated starting point.

The complete source collection is available after deployment at `downloads/artifactloop-100.zip`. Display the original technology label when importing: React, Vue, and Svelte have native component entries; Astro uses an Astro page; HTML is a static starter. These are landing-page templates with demonstration interactions. Connect real backends, checkout, booking, email delivery, and account services as required by the project.

Preserve `demoNotice` until fictional brand names, testimonials, prices, schedules, and offerings have been replaced with project-approved content. Keep photograph credits with exported sources and consult [image licensing](image-credits.md) before changing how the images are distributed. The code's MIT license does not relicense the Unsplash photographs.
