import { visit } from 'unist-util-visit';

// Syntax: > [!TYPE] Optional title. The box types are the ones of the LaTeX scripts in eskopp/Skripte,
// the GitHub style names (NOTE, TIP, ...) stay valid and map to the same boxes.
const BOXES = {
  merke: 'Merke',
  ergaenzung: 'Ergänzung',
  achtung: 'Vorsicht',
  wichtig: 'Besonders wichtig',
  unsicher: 'Noch nicht sicher',
  selbsttest: 'Selbsttest',
  vertiefung: 'Vertiefung',
};

const ALIASES = {
  note: 'merke',
  empfehlung: 'merke',
  tip: 'ergaenzung',
  beispiel: 'ergaenzung',
  musterantwort: 'ergaenzung',
  caution: 'achtung',
  important: 'wichtig',
  warning: 'unsicher',
  moeglich: 'unsicher',
  anmerkung: 'vertiefung',
};

export default function remarkCallouts() {
  return (tree) => {
    visit(tree, 'blockquote', (node) => {
      const first = node.children[0];
      const text = first?.type === 'paragraph' ? first.children[0] : null;
      if (text?.type !== 'text') return;

      const match = text.value.match(/^\[!(\w+)\][ \t]*([^\n]*)\n?/);
      if (!match) return;
      const raw = match[1].toLowerCase();
      const type = BOXES[raw] ? raw : ALIASES[raw];
      if (!type) return;

      const title = match[2].trim() || BOXES[type];
      text.value = text.value.slice(match[0].length);
      if (!text.value) first.children.shift();
      if (first.children.length === 0) node.children.shift();

      node.data = { hName: 'div', hProperties: { className: ['callout', `callout-${type}`], role: 'note' } };
      node.children.unshift({
        type: 'paragraph',
        data: { hProperties: { className: ['callout-title'] } },
        children: [{ type: 'text', value: title }],
      });
    });
  };
}
