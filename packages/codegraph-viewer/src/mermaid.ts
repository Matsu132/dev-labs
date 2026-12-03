import type { CodeGraph } from './index.js';

const maxNodes = 100;
const maxEdges = 200;
const maxBytes = 32 * 1024;

function label(path: string): string {
  // Encode all syntax-bearing characters as plain visible tokens, never Mermaid/HTML entities.
  return Array.from(path, char => /^[A-Za-z0-9 ._/-]$/.test(char)
    ? char
    : '_u' + char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0') + '_').join('');
}

export function renderMermaid(graph: CodeGraph): string {
  if (graph.nodes.length > maxNodes) throw Error('Mermaid output exceeds 100 nodes');
  const paths = graph.nodes.map(node => node.id).sort();
  const ids = new Map(paths.map((path, id) => [path, id]));
  const edgeKeys = new Set<string>();
  const edges: [number, number][] = [];
  for (const edge of graph.edges) {
    if (edge.typeOnly) continue;
    const from = ids.get(edge.from), to = ids.get(edge.to);
    if (from === undefined || to === undefined) continue;
    const key = from + ':' + to;
    if (edgeKeys.has(key)) continue;
    edgeKeys.add(key);
    if (edges.length >= maxEdges) throw Error('Mermaid output exceeds 200 runtime edges');
    edges.push([from, to]);
  }
  edges.sort(([af, at], [bf, bt]) => af - bf || at - bt);
  const lines = ['flowchart LR',
    ...paths.map((path, id) => '  n' + id + '["' + label(path) + '"]'),
    ...edges.map(([from, to]) => '  n' + from + ' --> n' + to),
  ];
  const output = lines.join('\n') + '\n';
  if (Buffer.byteLength(output) > maxBytes) throw Error('Mermaid output exceeds 32 KiB');
  return output;
}
