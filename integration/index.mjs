import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import * as pagefind from 'pagefind';
import remarkCallouts from './remark-callouts.mjs';
import rehypeHeadingMath from './rehype-heading-math.mjs';

const VIRTUAL_ID = 'virtual:astrostudium/config';

const defaults = {
  name: 'AstroStudium',
  menu: null,
  logo: '',
  editUrl: '',
  moduleKinds: ['skript', 'uebung', 'hausaufgaben', 'praktikum'],
  seriesFolders: ['uebung', 'hausaufgaben', 'praktikum', 'unterlagen'],
  flatUrls: true,
  footerLinks: [],
};

const themeFile = (path) => fileURLToPath(new URL(`../theme/${path}`, import.meta.url));

function virtualConfig(config) {
  return {
    name: 'astrostudium-config',
    resolveId: (id) => (id === VIRTUAL_ID ? `\0${VIRTUAL_ID}` : undefined),
    load: (id) => (id === `\0${VIRTUAL_ID}` ? `export default ${JSON.stringify(config)};` : undefined),
  };
}

// Old URLs are redirect pages and do not belong into the sitemap.
function dropRedirectsFromSitemap(site) {
  const redirects = new Set();
  const walk = (dir, url) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        if (name !== 'pagefind' && name !== '_astro') walk(path, `${url}${name}/`);
      } else if (name === 'index.html' && readFileSync(path, 'utf8').slice(0, 600).includes('http-equiv="refresh"')) {
        redirects.add(url);
      }
    }
  };
  walk(site, '/');

  for (const file of readdirSync(site).filter((name) => /^sitemap-\d+\.xml$/.test(name))) {
    const xml = readFileSync(join(site, file), 'utf8');
    const kept = xml.replace(/<url><loc>([^<]*)<\/loc>.*?<\/url>/g, (entry, loc) => (redirects.has(new URL(loc).pathname) ? '' : entry));
    writeFileSync(join(site, file), kept);
  }
}

export default function astrostudium(options = {}) {
  const config = { ...defaults, ...options };

  return {
    name: 'astrostudium',
    hooks: {
      'astro:config:setup': ({ injectRoute, updateConfig }) => {
        updateConfig({
          vite: { plugins: [tailwindcss(), virtualConfig(config)], ssr: { noExternal: ['astrostudium'] } },
          markdown: {
            processor: unified({ remarkPlugins: [remarkMath, remarkCallouts], rehypePlugins: [rehypeKatex, rehypeHeadingMath] }),
          },
        });
        injectRoute({ pattern: '/', entrypoint: themeFile('pages/index.astro') });
        injectRoute({ pattern: '/[...slug]', entrypoint: themeFile('pages/[...slug].astro') });
        injectRoute({ pattern: '/[...slug].md', entrypoint: themeFile('pages/markdown.ts') });
      },
      'astro:build:done': async ({ dir }) => {
        const site = fileURLToPath(dir);
        const { index } = await pagefind.createIndex({ excludeSelectors: [".katex"] });
        await index.addDirectory({ path: site });
        await index.writeFiles({ outputPath: `${site}pagefind` });
        await pagefind.close();
        dropRedirectsFromSitemap(site);
      },
    },
  };
}
