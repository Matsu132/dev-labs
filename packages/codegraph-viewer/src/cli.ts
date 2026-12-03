#!/usr/bin/env node
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {buildGraph,renderHtml} from './index.js';
import {buildPythonGraph} from './python.js';
import {GraphQuery,resultEnvelope} from './query.js';
import {renderMermaid} from './mermaid.js';
import {checkBoundaries,loadBoundaryRules} from './boundaries.js';

const usage = 'Usage: codegraph-viewer [--python] [--exclude-dir <directory>]... [--fail-on-unresolved] [--fail-on-cycle | --fail-on-new-cycle <baseline.json>] [source-directory] [output.html|output.json]\n       codegraph-viewer [--python] [--exclude-dir <directory>]... --dependents <file> [--depth <1-4>] [source-directory] [output.json]\n       codegraph-viewer [--python] [--exclude-dir <directory>]... --mermaid [source-directory] [output.mmd]\n       codegraph-viewer [--python] [--exclude-dir <directory>]... --boundaries <rules.json> [source-directory] [output.json]';

function cycleKey(group: string[]): string {
  return JSON.stringify([...group].sort());
}

async function loadCycleBaseline(filename: string): Promise<Set<string>> {
  let report: unknown;
  try {
    report = JSON.parse(await readFile(filename, 'utf8')) as unknown;
  } catch {
    throw Error('Invalid cycle baseline: expected a readable Codegraph JSON report');
  }

  if (report === null || typeof report !== 'object' || !('nodes' in report) ||
      !Array.isArray(report.nodes) || !('edges' in report) || !Array.isArray(report.edges) ||
      !('unresolved' in report) || !Array.isArray(report.unresolved) ||
      !('cycles' in report) || !Array.isArray(report.cycles)) {
    throw Error('Invalid cycle baseline: expected a Codegraph JSON report');
  }

  const known = new Set<string>();
  const paths = new Set<string>();
  for (const node of report.nodes as unknown[]) {
    if (node === null || typeof node !== 'object' || !('id' in node) ||
        typeof node.id !== 'string' || node.id.split('/').some(part => !part || part === '.' || part === '..')) {
      throw Error('Invalid cycle baseline: expected relative node paths');
    }
    paths.add(node.id);
  }
  for (const group of report.cycles as unknown[]) {
    if (!Array.isArray(group) || group.length === 0 ||
        !group.every((member: unknown): member is string => typeof member === 'string' && paths.has(member)) ||
        new Set(group).size !== group.length) {
      throw Error('Invalid cycle baseline: malformed cycle group');
    }
    known.add(cycleKey(group));
  }
  return known;
}
const args=process.argv.slice(2);
const positional: string[] = [];
const excludeDirs: string[] = [];
let flags = true;
let python = false;
let failOnCycle = false;
let mermaid = false;
let failOnUnresolved = false;
let baselineFile: string | undefined;
let boundaryFile: string | undefined;
let help = false;
let invalid = false;
let seed: string | undefined;
let depth: number | undefined;
for (let index = 0; index < args.length; index++) {
  const arg = args[index];
  if (flags && arg === '--') { flags = false; continue; }
  if (flags && arg === '--python') { python = true; continue; }
  if (flags && arg === '--fail-on-unresolved') { failOnUnresolved = true; continue; }
  if (flags && arg === '--mermaid') { mermaid = true; continue; }
  if (flags && arg === '--fail-on-cycle') { failOnCycle = true; continue; }
  if (flags && arg === '--fail-on-new-cycle') {
    const value = args[index + 1];
    if (baselineFile || !value || value.startsWith('-')) invalid = true;
    else { baselineFile = value; index++; }
    continue;
  }
  if (flags && arg === '--boundaries') {
    const value = args[index + 1];
    if (boundaryFile || !value || value.startsWith('-')) invalid = true;
    else { boundaryFile = value; index++; }
    continue;
  }
  if (flags && arg === '--dependents') {
    const value = args[index + 1];
    if (seed || !value || value.startsWith('-')) invalid = true;
    else { seed = value; index++; }
    continue;
  }
  if (flags && arg === '--depth') {
    const value = args[index + 1];
    if (depth !== undefined || !value || !/^[1-4]$/.test(value)) invalid = true;
    else { depth = Number(value); index++; }
    continue;
  }
  if (flags && arg === '--exclude-dir') {
    const value = args[index + 1];
    if (!value || value.startsWith('-')) invalid = true;
    else { excludeDirs.push(value); index++; }
    continue;
  }
  if (flags && arg === '--help') { help = true; continue; }
  if (flags && arg.startsWith('-')) invalid = true;
  else positional.push(arg);
}

if (invalid || (failOnCycle && baselineFile) || (seed && (failOnCycle || baselineFile || failOnUnresolved)) ||
    (mermaid && (seed || failOnCycle || baselineFile || failOnUnresolved)) ||
    (boundaryFile && (seed || mermaid || failOnCycle || baselineFile || failOnUnresolved)) ||
    (depth !== undefined && !seed) || positional.length > 2) {
  console.error(usage);
  process.exitCode = 1;
} else if (help) {
  console.log(usage);
} else {
  try {
    const root = positional[0] ?? '.';
    const build = python ? buildPythonGraph : buildGraph;
    if (boundaryFile) {
      const output = positional[1];
      if (output !== undefined && !/\.json$/i.test(output)) throw Error('Boundary report output must end in .json');
      const rules = await loadBoundaryRules(boundaryFile).catch(()=>{throw Error('Invalid boundary rules: expected a local JSON file with 1–64 literal from/to directory pairs (64 KiB max)');});
      const graph = await build(root,{excludeDirs});
      const report = checkBoundaries(graph,rules);
      const result = resultEnvelope(report);
      if (result.isError) throw Error('Boundary report exceeds response budget');
      const json = result.content[0].text+'\n';
      if (output === undefined) process.stdout.write(json);
      else await writeFile(path.resolve(output),json,{flag:'wx',mode:0o600});
      if(report.total)process.exitCode = 2;
    } else if (mermaid) {
      const output = path.resolve(positional[1] ?? 'codegraph.mmd');
      if (!/\.mmd$/i.test(output)) throw Error('Mermaid output must end in .mmd');
      const graph = await build(root,{excludeDirs});
      await writeFile(output, renderMermaid(graph), {flag:'wx',mode:0o600});
      console.log('Wrote '+output);
    } else if (seed) {
      const output = positional[1];
      if (output !== undefined && !/\.json$/i.test(output)) throw Error('Dependents output must end in .json');
      const graph = await build(root,{excludeDirs});
      const result = resultEnvelope(new GraphQuery(graph).runtimeDependents(seed,depth));
      if (result.isError) throw Error('Dependents report exceeds response budget; retry with a lower depth');
      const json = result.content[0].text+'\n';
      if (output === undefined) process.stdout.write(json);
      else await writeFile(path.resolve(output),json,{flag:'wx',mode:0o600});
    } else {
      const output = path.resolve(positional[1] ?? 'codegraph.html');
      if (!/\.(html|json)$/i.test(output)) throw Error('Output must end in .html or .json');
      const baseline = baselineFile ? await loadCycleBaseline(baselineFile) : undefined;
      const graph = await build(root,{excludeDirs});
      await writeFile(output, /\.json$/i.test(output) ? JSON.stringify(graph,null,2) : renderHtml(graph), {flag:'wx',mode:0o600});
      console.log('Wrote '+output+' ('+graph.nodes.length+' files, '+graph.edges.length+' edges)');
      const unresolved = python ? graph.unresolved.filter(entry=>!entry.external).length : graph.unresolved.length;
      if (failOnUnresolved && unresolved) {
        console.error('Unresolved local imports: '+unresolved);
        process.exitCode = 2;
      }
      if (baseline) {
        const additional = graph.cycles.filter(group => !baseline.has(cycleKey(group)));
        if (additional.length) {
          console.error('New runtime dependency cycle groups: '+additional.length);
          process.exitCode = 2;
        }
      } else if (failOnCycle && graph.cycles.length) {
        console.error('Runtime dependency cycle groups: '+graph.cycles.length);
        process.exitCode = 2;
      }
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Graph generation failed');
    process.exitCode = 1;
  }
}
