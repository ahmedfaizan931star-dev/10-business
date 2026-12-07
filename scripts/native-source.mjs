import { parseFragment } from 'parse5';
import { escape, documentHead, REPO, SITE } from './lib.mjs';

const VOID = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
const BOOL = new Set(['checked','disabled','required','multiple','hidden','open','autofocus','readonly','selected','controls','loop','muted','playsinline']);
const ATTRS = { class:'className', for:'htmlFor', tabindex:'tabIndex', readonly:'readOnly', autocomplete:'autoComplete', autofocus:'autoFocus', maxlength:'maxLength', minlength:'minLength', colspan:'colSpan', rowspan:'rowSpan', srcset:'srcSet', crossorigin:'crossOrigin', fetchpriority:'fetchPriority', playsinline:'playsInline', viewbox:'viewBox', 'stroke-width':'strokeWidth', 'stroke-linecap':'strokeLinecap', 'stroke-linejoin':'strokeLinejoin', 'fill-rule':'fillRule', 'clip-rule':'clipRule' };

export function htmlToJsx(html) {
  const render = node => {
    if (node.nodeName === '#text') return `{${JSON.stringify(node.value)}}`;
    if (!node.tagName) return '';
    const attrs = (node.attrs || []).map(({name, value}) => {
      const attr = ATTRS[name] || name;
      if (name === 'style') {
        const obj = Object.fromEntries(value.split(';').filter(x => x.trim()).map(item => {
          const i = item.indexOf(':');
          const key = item.slice(0, i).trim();
          return [key.startsWith('--') ? key : key.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), item.slice(i + 1).trim()];
        }));
        return `style={${JSON.stringify(obj)}}`;
      }
      if (BOOL.has(name)) return `${attr}={true}`;
      if (name === 'value' && node.tagName === 'input') return `defaultValue={${JSON.stringify(value)}}`;
      return `${attr}={${JSON.stringify(value)}}`;
    }).join(' ');
    return `<${node.tagName}${attrs ? ' ' + attrs : ''}${VOID.has(node.tagName) ? ' />' : `>${(node.childNodes || []).map(render).join('')}</${node.tagName}>`}`;
  };
  return parseFragment(html).childNodes.map(render).join('\n');
}

function protectBraces(html) { return html.replace(/\{/g, '&#123;').replace(/\}/g, '&#125;'); }
export function projectFiles(t, markup, { standalone = false, versions } = {}) {
  const shared = standalone ? './' : '../../src/templates/';
  const head = documentHead(t).replace('../../favicon.svg', standalone ? './favicon.svg' : '../../favicon.svg');
  const shell = (body, entry) => `<!doctype html>\n<html lang="en"><head>${head}</head><body>${body}<script type="module" src="${entry}"></script></body></html>\n`;
  const files = {};
  const dependencies = {};
  const devDependencies = {};
  const use = (pkg, dev = false) => (dev ? devDependencies : dependencies)[pkg] = versions[pkg];
  if (t.stack !== 'Astro') use('vite', true);
  if (t.stack === 'HTML') {
    files['index.html'] = shell(markup, './main.js');
    files['main.js'] = `import '${shared}template.css';\nimport { initInteractions } from '${shared}interactions.js';\ninitInteractions();\n`;
  }
  if (t.stack === 'React') {
    use('react'); use('react-dom'); use('@vitejs/plugin-react', true);
    files['index.html'] = shell(`<div id="app">${markup}</div>`, './main.jsx');
    const imageImport = standalone ? `import heroImage from './${t.image}';\n` : '';
    const jsx = standalone ? htmlToJsx(markup).replaceAll(`src={${JSON.stringify('./' + t.image)}}`, 'src={heroImage}') : htmlToJsx(markup);
    files['App.jsx'] = `import React, { useEffect } from 'react';\nimport { initInteractions } from '${shared}interactions.js';\n${imageImport}\nexport default function App() {\n  useEffect(() => initInteractions(), []);\n  return (<>${jsx}</>);\n}\n`;
    files['main.jsx'] = `import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App.jsx';\nimport '${shared}template.css';\ncreateRoot(document.getElementById('app')).render(<App />);\n`;
    files['vite.config.js'] = `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nexport default defineConfig({ base: './', plugins: [react()] });\n`;
  }
  if (t.stack === 'Vue') {
    use('vue'); use('@vitejs/plugin-vue', true);
    files['index.html'] = shell(`<div id="app">${markup}</div>`, './main.js');
    files['App.vue'] = `<script setup>\nimport { onMounted, onBeforeUnmount } from 'vue';\nimport { initInteractions } from '${shared}interactions.js';\nlet dispose;\nonMounted(() => { dispose = initInteractions(); });\nonBeforeUnmount(() => dispose?.());\n</script>\n<template>\n${markup}\n</template>\n`;
    files['main.js'] = `import { createApp } from 'vue';\nimport App from './App.vue';\nimport '${shared}template.css';\ncreateApp(App).mount('#app');\n`;
    files['vite.config.js'] = `import { defineConfig } from 'vite';\nimport vue from '@vitejs/plugin-vue';\nexport default defineConfig({ base: './', plugins: [vue()] });\n`;
  }
  if (t.stack === 'Svelte') {
    use('svelte'); use('@sveltejs/vite-plugin-svelte', true);
    files['index.html'] = shell(`<div id="app">${markup}</div>`, './main.js');
    const imageImport = standalone ? `import heroImage from './${t.image}';\n` : '';
    const body = standalone ? protectBraces(markup).replaceAll(`src="${escape('./' + t.image)}"`, 'src={heroImage}') : protectBraces(markup);
    files['App.svelte'] = `<script>\nimport { onMount } from 'svelte';\nimport { initInteractions } from '${shared}interactions.js';\n${imageImport}onMount(() => initInteractions());\n</script>\n${body}\n`;
    files['main.js'] = `import { mount } from 'svelte';\nimport App from './App.svelte';\nimport '${shared}template.css';\nconst target = document.getElementById('app');\ntarget.replaceChildren();\nmount(App, { target });\n`;
    files['vite.config.js'] = `import { defineConfig } from 'vite';\nimport { svelte } from '@sveltejs/vite-plugin-svelte';\nexport default defineConfig({ base: './', plugins: [svelte()] });\n`;
  }
  if (t.stack === 'Astro') {
    use('astro');
    const astroShared = standalone ? '../../' : '../../../../src/templates/';
    files['src/pages/index.astro'] = `---\nimport '${astroShared}template.css';\n---\n<!doctype html>\n<html lang="en"><head>${head}</head><body>\n${protectBraces(markup)}\n<script>\nimport { initInteractions } from '${astroShared}interactions.js';\ninitInteractions();\n</script>\n</body></html>\n`;
    files['astro.config.mjs'] = `import { defineConfig } from 'astro/config';\nexport default defineConfig({ output: 'static', base: '/', trailingSlash: 'always' });\n`;
  }
  if (t.stack === 'HTML') files['vite.config.js'] = `import { defineConfig } from 'vite';\nexport default defineConfig({ base: './' });\n`;
  const scripts = t.stack === 'Astro' ? { dev: 'astro dev', build: 'astro build', preview: 'astro preview' } : { dev: 'vite', build: 'vite build', preview: 'vite preview' };
  files['package.json'] = JSON.stringify({ name: `artifactloop-${t.slug}`, version: '1.0.0', private: true, type: 'module', engines: { node: '>=24.0.0' }, scripts, dependencies, devDependencies }, null, 2) + '\n';
  files['template.json'] = JSON.stringify(t, null, 2) + '\n';
  files['README.md'] = `# ${t.name}\n\n${t.description}\n\n**Stack:** ${t.stack} · **Category:** ${t.categoryLabel}\n\n[Preview](${SITE}templates/${t.slug}/) · [Gallery](${SITE}) · [Repository](${REPO})\n\n## Run this starter\n\nUse Node.js 24 or newer. ${standalone ? 'This ZIP includes the complete source, shared styles, local interaction code, and its licensed photograph.' : 'In this repository, install dependencies at the repository root. The standalone ZIP from the gallery includes all shared files and its photograph.'}\n\n\`\`\`sh\n${standalone ? 'npm install\nnpm run dev' : 'cd ../..\nnpm ci\nnpm run build\nnpm run preview'}\n\`\`\`\n\n${standalone ? 'Run `npm run build` to produce `dist/`. For a subdirectory deployment, set the framework base path appropriately. Astro uses `astro.config.mjs`; Vite starters use a relative base.' : 'For an independent project, download this template’s ZIP from the gallery, unzip it, then run `npm install` and `npm run dev`.'}\n\n## Customize\n\nEdit ${t.stack === 'HTML' ? '`index.html`' : t.stack === 'Astro' ? '`src/pages/index.astro`' : '`App.' + ({ React: 'jsx', Vue: 'vue', Svelte: 'svelte' }[t.stack]) + '`'} for content and layout, and ${standalone ? '`template.css`' : '`../../src/templates/template.css`'} for the design system. The markup is native to the named framework. No iframe or remote component library is required.\n\nAll brands, statistics, testimonials, pricing and product details are fictional demonstration copy. Forms validate and respond locally; they do not submit, send email, accept payment, authenticate, or create bookings. Connect your own backend before commercial launch.\n\nOriginal code is MIT licensed. Photographs retain the separate terms listed in ${standalone ? '`IMAGE-CREDITS.md`' : '`../../docs/image-credits.md`'}.\n`;
  return files;
}
