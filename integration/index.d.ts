import type { AstroIntegration } from 'astro';

export interface MenuItem {
  label: string;
  href?: string;
  children?: MenuItem[];
}

export interface AstroStudiumOptions {
  name?: string;
  /** Header menu. Leave unset for an automatic menu from the top level folders, use `[]` for no menu. */
  menu?: MenuItem[];
  logo?: string;
  editUrl?: string;
  /** Folders inside a module that become sections, in this order. */
  moduleKinds?: string[];
  /** Folders inside a module whose pages keep their full path in the URL (numbered series such as exercise sheets). */
  seriesFolders?: string[];
  /** Give articles inside a module the short URL `/<module>/<article>/`. Old URLs redirect. Default true. */
  flatUrls?: boolean;
  /** Links in the footer. */
  footerLinks?: { label: string; href: string }[];
}

export default function astrostudium(options?: AstroStudiumOptions): AstroIntegration;
