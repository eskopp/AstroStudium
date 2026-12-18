import { visit } from 'unist-util-visit';

// Astro builds the table of contents and the heading ids from the text of a heading. KaTeX adds a MathML copy
// and the TeX source to every formula, so a heading with a formula would read "O2\mathrm{O_2}O2".
// Dropping the MathML copy inside headings leaves the visible formula text.
export default function rehypeHeadingMath() {
  return (tree) => {
    visit(tree, 'element', (node) => {
      if (!/^h[1-6]$/.test(node.tagName)) return;
      visit(node, 'element', (child, index, parent) => {
        const classes = child.properties?.className;
        if (parent && Array.isArray(classes) && classes.includes('katex-mathml')) {
          parent.children.splice(index, 1);
          return ['skip', index];
        }
      });
    });
  };
}
