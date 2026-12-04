import {readFileSync, statSync} from 'node:fs';
import {join, resolve} from 'node:path';
import process from 'node:process';
import {fileURLToPath, pathToFileURL} from 'node:url';

const artifacts = {
  'codegraph-viewer': ['dist/cli.js', 'dist/mcp.js'],
  'mcp-annotation-behavior-check': ['dist/src/cli.js'],
  'mcp-catalog-lint': ['dist/cli.js', 'dist/mcp.js'],
  'mcp-origin-policy-check': ['dist/index.js'],
  'mcp-pagination-guard': ['dist/index.js'],
  'mcp-resource-route-check': ['dist/src/cli.js'],
  'mcp-result-contract-check': ['dist/src/cli.js'],
  'mcp-subscription-contract-check': ['dist/src/cli.js'],
  'mcp-tool-pin': ['dist/cli.js'],
};
const noBuildEntrypoints = {
  'agent-skill-evals-check': ['bin/check.mjs'],
};
const defaultRoot = fileURLToPath(new URL('../',import.meta.url));
const usage = 'Usage: node scripts/preflight-tool.mjs [--root PATH] <package>';

function triple(value) {
  if (typeof value !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u.test(value)) return null;
  const numbers = value.split('.').map(Number);
  return numbers.every(Number.isSafeInteger) ? numbers : null;
}

// The repository uses one explicit lower version and an exclusive upper major.
function engine(required) {
  if (typeof required !== 'string') return null;
  const match = required.match(/^>=(\S+) <(0|[1-9]\d*)$/u);
  if (!match) return null;
  const minimum = triple(match[1]);
  const exclusiveMajor = Number(match[2]);
  return minimum && Number.isSafeInteger(exclusiveMajor) && minimum[0] < exclusiveMajor ?
    {minimum,exclusiveMajor} : null;
}

function versionCompatible(actual, spec) {
  const parsed = triple(actual);
  if (!parsed || parsed[0] >= spec.exclusiveMajor) return false;
  for (const [index,n] of parsed.entries()) {
    if (n !== spec.minimum[index]) return n > spec.minimum[index];
  }
  return true;
}

function manifest(path) {
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > 65_536) throw new Error('Invalid manifest');
  return JSON.parse(readFileSync(path,'utf8'));
}

function hasEntrypoint(path) {
  try {
    return statSync(path).isFile();
  } catch(error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
    throw error;
  }
}

export function inspectTool(root,name,version=process.versions.node) {
  const noBuild = Object.hasOwn(noBuildEntrypoints,name);
  if (!noBuild && !Object.hasOwn(artifacts,name)) return {status:'unknown_package'};
  const pkgDir = 'packages/'+name;
  try {
    const shared = manifest(join(root,'package.json'));
    const pkg = manifest(join(root,pkgDir,'package.json'));
    const required = shared?.engines?.node;
    const spec = engine(required);
    if (!spec || !Array.isArray(shared?.workspaces) || !shared.workspaces.every(dir=>typeof dir==='string') ||
        pkg?.name !== name || pkg?.engines?.node !== required) return {status:'invalid_checkout'};
    const workspace = shared.workspaces.includes(pkgDir);
    const compatible = versionCompatible(version,spec);
    const entrypoints = (noBuild ? noBuildEntrypoints[name] : artifacts[name]).map(path=>({
      path:pkgDir+'/'+path,
      present:hasEntrypoint(join(root,pkgDir,path)),
    }));
    const present = entrypoints.every(file=>file.present);
    const status = !compatible ? 'wrong_node' :
      noBuild ? (present ? 'ready_no_build' : 'missing_source_entrypoint') :
      present ? 'ready' : 'unbuilt';
    return {
      status,
      package:name,
      setup:{mode:workspace ? 'workspace' : 'standalone',cwd:workspace ? '.' : pkgDir},
      node:{actual:version,required,compatible},
      entrypoints,
    };
  } catch {
    return {status:'invalid_checkout'};
  }
}

function main(args) {
  if (args.length===1 && args[0]==='--help') {
    console.log(usage);
    return 0;
  }
  const input = args.length===1 && !args[0].startsWith('-') ? {root:defaultRoot,name:args[0]} :
    args.length===3 && args[0]==='--root' && args[1] && !args[2].startsWith('-') ?
      {root:resolve(args[1]),name:args[2]} : null;
  const report = input ? inspectTool(input.root,input.name) : {status:'invalid_arguments'};
  console.log(JSON.stringify(report));
  return ['ready','ready_no_build'].includes(report.status) ? 0 :
    ['unbuilt','wrong_node','missing_source_entrypoint'].includes(report.status) ? 1 : 2;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  process.exitCode = main(process.argv.slice(2));
}
