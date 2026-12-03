import assert from 'node:assert/strict';
import {log} from 'node:console';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join} from 'node:path';
import {clearTimeout, setTimeout} from 'node:timers';
import {fileURLToPath, URL} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const cwd = mkdtempSync(join(tmpdir(), 'mcp-catalog-lint-pack-'));
const bin = 'mcp-catalog-lint';
const npm = (args, commandDirectory, timeout) => execFileSync('npm', args, {
  cwd: commandDirectory,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
  timeout,
  killSignal: 'SIGKILL',
});

let timeout;
let client;
try {
  // CI has already built the checkout. Test the current packed files without rebuilding them during installation.
  const rootManifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const target = rootManifest.bin?.[bin];
  assert.equal(typeof target, 'string', 'Root manifest must declare the Catalog Lint bin');
  const packs = JSON.parse(npm(['pack', '--ignore-scripts', '--json', '--pack-destination', cwd], root, 30_000));
  assert.equal(packs.length, 1);
  const [{filename, files}] = packs;
  assert.equal(filename, basename(filename), 'npm must report a local tarball filename');
  assert.ok(files.some(file => file.path === target && file.size > 0), 'Packed files must include the declared bin target');

  writeFileSync(join(cwd, 'package.json'), JSON.stringify({name: 'catalog-lint-packed-smoke', private: true}));
  npm(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', '--prefer-offline', './' + filename], cwd, 90_000);
  const installedBin = join(cwd, 'node_modules', '.bin', bin);
  const installedTarget = join(cwd, 'node_modules', rootManifest.name, target);
  assert.equal(realpathSync(installedBin), realpathSync(installedTarget), 'Installed bin must resolve to the packaged file');

  client = new Client({name: 'packed-catalog-lint-test', version: '1.0.0'});
  const transport = new StdioClientTransport({command: installedBin, args: [], cwd});
  const protocolSmoke = async () => {
    await client.connect(transport);
    const {tools} = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name), ['lint_catalog']);
    const result = await client.callTool({
      name: 'lint_catalog',
      arguments: {catalog: {tools: [{name: 'hello', inputSchema: {type: 'object'}}]}},
    });
    assert.deepEqual(result.structuredContent, {findings: []});
  };
  await Promise.race([
    protocolSmoke(),
    new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error('Packed MCP stdio smoke exceeded 10 seconds')), 10_000);
    }),
  ]);
  log('Packed Catalog Lint binary initialized over stdio and returned a clean synthetic result');
} finally {
  clearTimeout(timeout);
  try {
    await client?.close();
  } finally {
    rmSync(cwd, {recursive: true, force: true});
  }
}
