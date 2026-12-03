import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('lists and calls lint_catalog over stdio', { timeout: 10_000 }, async (t) => {
  const client = new Client({ name: 'test-client', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: 'node',
    args: [fileURLToPath(new URL('../dist/mcp.js', import.meta.url))],
  });
  t.after(() => client.close());
  await client.connect(transport);

  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(({ name }) => name), ['lint_catalog']);

  const clean = await client.callTool({
    name: 'lint_catalog',
    arguments: { catalog: { tools: [{ name: 'hello', inputSchema: { type: 'object' } }] } },
  });
  assert.deepEqual(clean.structuredContent, { findings: [] });

  const invalid = await client.callTool({
    name: 'lint_catalog',
    arguments: { catalog: { resources: [{ name: 'guide' }] } },
  });
  assert.deepEqual(invalid.structuredContent.findings.map(({ code }) => code), ['URI']);

  const templates = await client.callTool({
    name: 'lint_catalog',
    arguments: { catalog: { resourceTemplates: [
      { name: 'Doc', uriTemplate: 'docs:///{id}' },
      { name: 'Doc', uriTemplate: 'archives:///{id}' },
      { name: 'Also a doc', uriTemplate: 'docs:///{id}' },
    ] } },
  });
  assert.deepEqual(templates.structuredContent.findings.map(({ code, path }) => [code, path]), [
    ['DUPLICATE_URI_TEMPLATE', '$.resourceTemplates[2].uriTemplate'],
  ]);

  const toolWithBooleanOutput = { name: 'bool', inputSchema: {type:'object'}, outputSchema: false };
  const catalog = {tools:[toolWithBooleanOutput]};
  const legacy = await client.callTool({ name:'lint_catalog', arguments:{catalog} });
  assert.deepEqual(legacy.structuredContent.findings.map(f => f.code), ['OUTPUT_SCHEMA']);
  const modern = await client.callTool({
    name:'lint_catalog', arguments:{catalog, outputSchemaProfile:'2026-07-28'},
  });
  assert.deepEqual(modern.structuredContent, {findings:[]});
  const unsupported = await client.callTool({
    name:'lint_catalog', arguments:{catalog, outputSchemaProfile:'unexpected'},
  });
  assert.equal(unsupported.isError, true);

  const uri = 'private://stdio-fixture';
  const duplicates = await client.callTool({
    name: 'lint_catalog',
    arguments: { catalog: { resources: [
      { name: 'first', uri },
      { name: 'second', uri },
    ], resourceTemplates: [{ name: 'first', uriTemplate: uri }] } },
  });
  assert.deepEqual(duplicates.structuredContent, {findings:[
    {code:'DUPLICATE_URI',path:'$.resources[1].uri',message:'Duplicate URI within static resources'},
  ]});
});
