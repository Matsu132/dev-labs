import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {lintCatalog} from '../dist/lint.js';

const tool = name => ({name,inputSchema:{type:'object'}});
const catalog = {tools:['x','X','A_9-z.data','a'.repeat(128),'b'.repeat(129),'日本語','name\n',' leading'].map(tool)};
const codes = ['TOOL_NAME_LENGTH','TOOL_NAME_CHARACTERS','TOOL_NAME_CHARACTERS','TOOL_NAME_CHARACTERS'];

test('portable naming is opt-in, case-sensitive, and checks exact ASCII boundaries', () => {
  assert.deepEqual(lintCatalog(catalog),[]);
  assert.deepEqual(lintCatalog(catalog,'legacy',{portableToolNames:true}).map(f=>[f.code,f.path]),
    codes.map((code,i)=>[code,'$.tools['+(4+i)+'].name']));
  const duplicate = lintCatalog({tools:[tool('ok'),tool('ok')]},'legacy',{portableToolNames:true});
  assert.deepEqual(duplicate.map(f=>f.code),['DUPLICATE_NAME']);
});

test('compiled CLI combines portable names with Inspector input and output profile selection', () => {
  const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
  const invoke = (...opts) => spawnSync(process.execPath,[cli,'--input-format','inspector-json','--format','json','--output-schema-profile','2026-07-28',...opts,'-'],{
    input:JSON.stringify({result:catalog}),encoding:'utf8',timeout:5000,
  });
  assert.equal(invoke().status,0);
  const strict = invoke('--portable-tool-names');
  assert.equal(strict.status,1,strict.stderr);
  assert.deepEqual(JSON.parse(strict.stdout).findings.map(f=>f.code),codes);
  assert.equal(invoke('--portable-tool-names','--portable-tool-names').status,2);
});

test('local MCP tool accepts the same opt-in', {timeout:10000}, async t => {
  const client = new Client({name:'portable-name-test',version:'1.0.0'});
  t.after(()=>client.close());
  await client.connect(new StdioClientTransport({
    command:process.execPath,args:[fileURLToPath(new URL('../dist/mcp.js', import.meta.url))],
  }));
  const call = options => client.callTool({name:'lint_catalog',arguments:{catalog,...options}});
  assert.deepEqual((await call({})).structuredContent,{findings:[]});
  assert.deepEqual((await call({portableToolNames:true})).structuredContent.findings.map(f=>f.code),codes);
});
