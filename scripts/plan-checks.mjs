import {createReadStream} from 'node:fs';
import process from 'node:process';
import {TextDecoder} from 'node:util';

const maxInputBytes = 256 * 1024;
const maxPaths = 4096;
const workspaces = ['mcp-catalog-lint', 'mcp-tool-pin'];
const standalone = {
  'codegraph-viewer': ['lint'],
  'mcp-annotation-behavior-check': ['lint'],
  'mcp-origin-policy-check': [],
  'mcp-pagination-guard': [],
  'mcp-resource-route-check': ['lint'],
  'mcp-result-contract-check': ['lint'],
  'mcp-subscription-contract-check': ['lint'],
};
const packages = [...workspaces, ...Object.keys(standalone)].sort();
const known = new Set(packages);
const sharedWorkspaceFiles = new Set(['package.json', 'package-lock.json']);
const sampleRegistry = [
  {
    id: 'typescript-export-pattern-null',
    directory: 'docs/dec4-typescript-export-pattern-null',
    test: 'docs/dec4-typescript-export-pattern-null/check.test.mjs',
    fixturePrefix: 'docs/dec4-typescript-export-pattern-null/fixture/',
    command: 'node --test docs/dec4-typescript-export-pattern-null/check.test.mjs',
  },
];
const usage = 'Usage: node scripts/plan-checks.mjs <paths.json|->';

function checkFor(name) {
  if (workspaces.includes(name)) {
    return {
      package: name,
      cwd: '.',
      commands: [
        'npm run lint --workspace=' + name,
        'npm run typecheck --workspace=' + name,
        'npm test --workspace=' + name,
      ],
    };
  }
  return {
    package: name,
    cwd: 'packages/' + name,
    commands: [
      ...standalone[name].map(script => 'npm run ' + script),
      'npm run typecheck',
      'npm test',
    ],
  };
}

function repositoryPath(path) {
  return typeof path === 'string' && path.length > 0 &&
    !/^[A-Za-z]:/.test(path) && !/[\\\u0000-\u001f\u007f]/u.test(path) &&
    path.split('/').every(part => part && part !== '.' && part !== '..');
}

function documentationPath(path) {
  return path === 'LICENSE' ||
    (!path.includes('/') && path.endsWith('.md')) ||
    /^(docs|skills|\.github\/ISSUE_TEMPLATE)\/.+\.md$/u.test(path);
}

function makePlan(paths) {
  if (!Array.isArray(paths) || paths.length > maxPaths || !paths.every(repositoryPath)) {
    throw new Error('Expected a JSON array of up to 4096 repository-relative paths.');
  }

  const affected = new Set();
  const unclassified = [];
  const documentation = [];
  const affectedSamples = new Set();
  for (const path of [...new Set(paths)].sort()) {
    const [, packageDir] = path.match(/^packages\/([^/]+)\//u) ?? [];
    const [, workflow] = path.match(/^\.github\/workflows\/([^/]+)\.yml$/u) ?? [];
    if (path === '.nvmrc') {
      for (const name of packages) affected.add(name);
    } else if (sharedWorkspaceFiles.has(path)) {
      for (const name of workspaces) affected.add(name);
    }
    else if (known.has(packageDir)) affected.add(packageDir);
    else if (known.has(workflow)) affected.add(workflow);
    else {
      const sample = sampleRegistry.find(row => path === row.test || path.startsWith(row.fixturePrefix));
      if (sample) affectedSamples.add(sample.id);
      else if (documentationPath(path)) documentation.push(path);
      else unclassified.push(path);
    }
  }

  const checks = [...affected].sort().map(checkFor);
  const sampleChecks = sampleRegistry.filter(sample => affectedSamples.has(sample.id))
    .map(sample => ({sample: sample.id, cwd: '.', commands: [sample.command]}));
  const status = unclassified.length > 0 ? 'needs_manual_check' :
    checks.length > 0 ? 'package_checks' :
    sampleChecks.length > 0 ? 'sample_checks' :
    documentation.length > 0 ? 'docs_only' : 'no_changes';
  return {status, checks, documentation, unclassified, ...(sampleChecks.length > 0 ? {sampleChecks} : {})};
}

async function readPaths(source) {
  const input = source === '-' ? process.stdin : createReadStream(source);
  const chunks = [];
  let bytes = 0;
  for await (const chunk of input) {
    bytes += chunk.byteLength;
    if (bytes > maxInputBytes) throw new Error('Path list exceeds 256 KiB.');
    chunks.push(chunk);
  }
  const raw = new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks, bytes));
  return JSON.parse(raw);
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length !== 1 || (args[0].startsWith('-') && args[0] !== '-')) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    const value = await readPaths(args[0]);
    console.log(JSON.stringify(makePlan(value), null, 2));
  } catch {
    console.error('Invalid path list. Supply a UTF-8 JSON array of up to 4096 repository-relative paths (256 KiB maximum).');
    process.exitCode = 2;
  }
}
