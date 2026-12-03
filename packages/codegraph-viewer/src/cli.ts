#!/usr/bin/env node
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {buildGraph,renderHtml} from './index.js';

const usage = 'Usage: codegraph-viewer [--fail-on-cycle] [source-directory] [output.html|output.json]';
const args=process.argv.slice(2);
const positional: string[] = [];
let flags = true;
let failOnCycle = false;
let help = false;
let invalid = false;
for (const arg of args) {
  if (flags && arg === '--') { flags = false; continue; }
  if (flags && arg === '--fail-on-cycle') { failOnCycle = true; continue; }
  if (flags && arg === '--help') { help = true; continue; }
  if (flags && arg.startsWith('-')) invalid = true;
  else positional.push(arg);
}

if (invalid || positional.length > 2) {
  console.error(usage);
  process.exitCode = 1;
} else if (help) {
  console.log(usage);
} else {
  try {
    const root = positional[0] ?? '.';
    const output = path.resolve(positional[1] ?? 'codegraph.html');
    if (!/\.(html|json)$/i.test(output)) throw Error('Output must end in .html or .json');
    const graph = await buildGraph(root);
    await writeFile(output, /\.json$/i.test(output) ? JSON.stringify(graph,null,2) : renderHtml(graph), {flag:'wx',mode:0o600});
    console.log('Wrote '+output+' ('+graph.nodes.length+' files, '+graph.edges.length+' edges)');
    if (failOnCycle && graph.cycles.length) {
      console.error('Runtime dependency cycle groups: '+graph.cycles.length);
      process.exitCode = 2;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Graph generation failed');
    process.exitCode = 1;
  }
}
