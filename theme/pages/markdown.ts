import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { findNode, getRedirects, getTree } from '../lib/nav';

const toPath = (id: string) => id.replace(/(^|\/)index$/, '');

export async function getStaticPaths() {
  const entries = await getCollection('docs');
  const root = await getTree();
  const redirects = await getRedirects();
  return entries
    .map((entry) => ({ entry, node: findNode(root, toPath(entry.id))! }))
    .filter(({ node }) => node.path !== '' && (!redirects.has(node.path) || redirects.get(node.path) === node.href))
    .map(({ entry, node }) => ({ params: { slug: node.href.replace(/^\/|\/$/g, '') }, props: { entry } }));
}

export const GET: APIRoute = ({ props }) => {
  const { entry } = props;
  const body = (entry.body ?? '')
    .split('\n')
    .filter((line) => !/^import\s.+\sfrom\s['"].+['"];?\s*$/.test(line) && !/^<[A-Z][A-Za-z0-9]*(\s[^>]*)?\/>\s*$/.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const lead = entry.data.description ? `\n\n${entry.data.description}` : '';
  return new Response(`# ${entry.data.title}${lead}\n\n${body}\n`, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
