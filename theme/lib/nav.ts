import { getCollection } from 'astro:content';
import config from 'virtual:astrostudium/config';

export type NavNode = {
  title: string;
  description?: string;
  abgabe?: Date;
  status?: 'offen' | 'in-arbeit' | 'abgegeben';
  bereich?: string;
  datum?: Date;
  related: string[];
  weight: number;
  /** Folder path of the content file, for example `exphy1/skript/bewegte-bezugssysteme/aequivalenzprinzip`. */
  path: string;
  /** Public URL. Articles deep inside a module are flattened to `/<module>/<article>/`. */
  href: string;
  hasPage: boolean;
  hasBody: boolean;
  children: NavNode[];
};

export type Group = { title?: string; node?: NavNode; id?: string; depth: number; items: NavNode[] };
// `node` is the topic page behind a group. It is linked when it has text of its own (`hasBody`).
export type Section = { node: NavNode; id: string; groups: Group[]; isSeries: boolean };

const hrefOf = (path: string) => (path ? `/${path}/` : '/');
const parentOf = (path: string) => path.split('/').slice(0, -1).join('/');
const lastOf = (path: string) => path.split('/').pop() ?? '';

const prettify = (segment: string) => segment.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

let cached: NavNode | undefined;
let nodeMap: Map<string, NavNode> | undefined;
let hrefMap: Map<string, NavNode> | undefined;
let redirectMap: Map<string, string> | undefined;

export async function getTree(): Promise<NavNode> {
  if (cached) return cached;

  const entries = await getCollection('docs');
  const nodes = new Map<string, NavNode>();

  const ensure = (path: string): NavNode => {
    let node = nodes.get(path);
    if (!node) {
      node = { title: prettify(lastOf(path)), related: [], weight: 100, path, href: hrefOf(path), hasPage: false, hasBody: false, children: [] };
      nodes.set(path, node);
      if (path) ensure(parentOf(path)).children.push(node);
    }
    return node;
  };

  ensure('');
  for (const entry of entries) {
    const path = entry.id.replace(/(^|\/)index$/, '');
    const node = ensure(path);
    node.title = entry.data.title;
    node.description = entry.data.description;
    node.abgabe = entry.data.abgabe;
    node.status = entry.data.status;
    node.bereich = entry.data.bereich;
    node.datum = entry.data.datum;
    node.related = entry.data.related;
    node.weight = entry.data.weight;
    node.hasPage = true;
    node.hasBody = (entry.body ?? '').replace(/^import\s.+$/gm, '').trim() !== '';
  }

  // A module with `bereich` lives directly under the site root (flat URL) but is listed under that section.
  for (const node of [...nodes.values()]) {
    if (!node.bereich) continue;
    const section = nodes.get(node.bereich);
    if (!section) throw new Error(`Bereich "${node.bereich}" von "${node.path}" existiert nicht.`);
    const parent = nodes.get(parentOf(node.path))!;
    parent.children = parent.children.filter((child) => child !== node);
    section.children.push(node);
  }

  for (const node of nodes.values()) {
    node.children.sort((a, b) => a.weight - b.weight || a.title.localeCompare(b.title, 'de', { numeric: true }));
  }

  nodeMap = nodes;
  cached = nodes.get('')!;
  flatten(nodes);
  return cached;
}

function moduleOfPath(path: string): NavNode | undefined {
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return undefined;
  const first = nodeMap!.get(segments[0]);
  if (first?.bereich) return first;
  return segments.length >= 2 ? nodeMap!.get(segments.slice(0, 2).join('/')) : undefined;
}

const relativePath = (node: NavNode, mod: NavNode) => node.path.slice(mod.path.length + 1).split('/');

/** Gives deep articles a short URL and collects every old URL that has to redirect. */
function flatten(nodes: Map<string, NavNode>) {
  const redirects = new Map<string, string>();
  const used = new Map<string, string>();
  for (const node of nodes.values()) if (node.hasPage) used.set(node.href, node.path);

  for (const node of nodes.values()) {
    if (!node.hasPage || node.path === '') continue;
    const mod = moduleOfPath(node.path);

    if (!mod) {
      if (node.children.length > 0 && !node.hasBody && !node.bereich) {
        redirects.set(node.path, `/#${node.path}`);
      }
      continue;
    }
    if (node === mod) continue;

    const rel = relativePath(node, mod);
    if (node.children.length > 0) {
      if (!node.hasBody) redirects.set(node.path, `${mod.href}#${rel.length === 1 ? 's' : 't'}-${rel.join('-')}`);
      continue;
    }
    if (config.flatUrls && rel.length >= 2 && !config.seriesFolders.includes(rel[0])) {
      const href = `${mod.href}${lastOf(node.path)}/`;
      const other = used.get(href);
      if (other) throw new Error(`Zwei Seiten bekommen dieselbe kurze URL ${href}: "${other}" und "${node.path}". Eine davon umbenennen.`);
      used.set(href, node.path);
      redirects.set(node.path, href);
      node.href = href;
    }
  }

  hrefMap = new Map();
  for (const node of nodes.values()) if (node.hasPage) hrefMap.set(node.href, node);
  redirectMap = redirects;
}

/** Old URL (without slashes at both ends) to new URL, for every page that moved or has no content of its own. */
export async function getRedirects(): Promise<Map<string, string>> {
  await getTree();
  return redirectMap!;
}

export function findNode(root: NavNode, path: string): NavNode | undefined {
  const key = path.split('/').filter(Boolean).join('/');
  return key === '' ? root : nodeMap?.get(key);
}

export function findByHref(href: string): NavNode | undefined {
  return hrefMap?.get(href);
}

/** The module a page belongs to: a top-level page with `bereich`, otherwise the second path level. */
export function moduleOf(root: NavNode, path: string): NavNode | undefined {
  void root;
  return moduleOfPath(path);
}

export function areaOf(mod: NavNode): NavNode | undefined {
  return mod.bereich ? nodeMap?.get(mod.bereich) : nodeMap?.get(parentOf(mod.path)) || undefined;
}

export function isModule(node: NavNode): boolean {
  return moduleOfPath(node.path)?.path === node.path;
}

/** Modules of the site grouped by their area, the order follows the `weight` of areas and modules. */
export function modulesByArea(root: NavNode): { area: NavNode; modules: NavNode[] }[] {
  return root.children
    .map((area) => ({ area, modules: area.children.filter((child) => child.hasPage && isModule(child)) }))
    .filter((group) => group.modules.length > 0);
}

function leaves(node: NavNode): NavNode[] {
  if (node.children.length === 0) return node.hasPage ? [node] : [];
  return node.children.flatMap(leaves);
}

/** Number of pages in a module, series such as lecture notes included. A module without any page is "in preparation". */
export const countPages = (mod: NavNode) => mod.children.flatMap(leaves).filter((node) => node.path !== mod.path).length;

export function latestDocuments(root: NavNode, limit: number): NavNode[] {
  return [...(nodeMap?.values() ?? [])]
    .filter((node) => node.hasPage && node.datum)
    .sort((a, b) => b.datum!.getTime() - a.datum!.getTime())
    .slice(0, limit);
}

function groupsOf(section: NavNode, mod: NavNode): Group[] {
  const groups: Group[] = [];
  const direct = section.children.filter((child) => child.children.length === 0 && child.hasPage);
  if (direct.length > 0) groups.push({ depth: 0, items: direct });

  const visit = (topic: NavNode, depth: number) => {
    const own = topic.children.filter((child) => child.children.length === 0 && child.hasPage);
    const id = `t-${relativePath(topic, mod).join('-')}`;
    if (own.length > 0 || topic.hasBody) groups.push({ title: topic.title, node: topic, id, depth, items: own });
    for (const sub of topic.children.filter((child) => child.children.length > 0)) visit(sub, depth + 1);
  };
  for (const topic of section.children.filter((child) => child.children.length > 0)) visit(topic, 1);
  return groups;
}

/** Everything a module offers, as sections (Skript, Übung, ...) with groups (topics) of pages. */
export function moduleSections(mod: NavNode): Section[] {
  const rank = (node: NavNode) => {
    const index = config.moduleKinds.indexOf(lastOf(node.path));
    return index === -1 ? config.moduleKinds.length : index;
  };
  const withChildren = mod.children.filter((child) => child.children.length > 0);
  const ordered = [...withChildren].sort((a, b) => rank(a) - rank(b) || a.weight - b.weight);
  const sections: Section[] = ordered.map((node) => ({
    node,
    id: `s-${lastOf(node.path)}`,
    groups: groupsOf(node, mod),
    isSeries: config.seriesFolders.includes(lastOf(node.path)),
  }));
  const single = mod.children.filter((child) => child.children.length === 0 && child.hasPage);
  if (single.length > 0) sections.unshift({ node: mod, id: 's-seiten', groups: [{ items: single }], isSeries: false });
  return sections;
}

export type Crumb = { title: string; href: string };

export function breadcrumbs(node: NavNode): Crumb[] {
  const crumbs: Crumb[] = [];
  const mod = moduleOfPath(node.path);
  if (mod) {
    const area = areaOf(mod);
    if (area && area.path !== '') crumbs.push({ title: area.title, href: `/#${area.path}` });
    if (node !== mod) {
      crumbs.push({ title: mod.title, href: mod.href });
      const rel = relativePath(node, mod);
      for (let i = 1; i < rel.length; i++) {
        const ancestor = nodeMap?.get([mod.path, ...rel.slice(0, i)].join('/'));
        if (!ancestor) continue;
        const target = redirectMap?.get(ancestor.path) ?? ancestor.href;
        crumbs.push({ title: ancestor.title, href: target });
      }
    }
  } else {
    let current = parentOf(node.path);
    const parents: Crumb[] = [];
    while (current) {
      const parent = nodeMap?.get(current);
      if (parent) parents.unshift({ title: parent.title, href: redirectMap?.get(parent.path) ?? parent.href });
      current = parentOf(current);
    }
    crumbs.push(...parents);
  }
  return crumbs;
}

/** Pages of the same section in reading order, used for previous and next links. */
export function readingOrder(mod: NavNode, node: NavNode): NavNode[] {
  const section = moduleSections(mod).find((s) => s.groups.some((g) => g.items.includes(node)));
  return section ? section.groups.flatMap((g) => g.items) : [];
}

/** Other pages of the same topic plus the pages named in `related`. */
export function relatedPages(mod: NavNode, node: NavNode): NavNode[] {
  const explicit = node.related
    .map((href) => hrefMap?.get(href) ?? nodeMap?.get(href.replace(/^\/+|\/+$/g, '')))
    .filter((found): found is NavNode => !!found && found !== node);
  const group = moduleSections(mod)
    .flatMap((s) => s.groups)
    .find((g) => g.items.includes(node));
  const siblings = (group?.title ? group.items : []).filter((item) => item !== node && !explicit.includes(item));
  return [...explicit, ...siblings].slice(0, 6);
}
