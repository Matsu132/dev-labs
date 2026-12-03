#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { lintCatalog, outputSchemaProfiles } from './lint.js';

const server = new McpServer({ name: 'mcp-catalog-lint', version: '0.1.0' });

server.registerTool(
  'lint_catalog',
  {
    description: 'Check a JSON snapshot of MCP tools, resources, prompts, and resource templates and return lint findings.',
    inputSchema: {
      catalog: z.json().describe('The catalog snapshot to check'),
      checkIcons: z.boolean().optional().describe('Check only catalog icon metadata shape (default: false)'),
      portableToolNames: z.boolean().optional().describe('Check MCP tool-name portability recommendations (default: false)'),
      outputSchemaProfile: z.enum(outputSchemaProfiles).optional().describe('Output schema shape rules (default: legacy)'),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  ({ catalog, outputSchemaProfile, portableToolNames, checkIcons }) => {
    const result = { findings: lintCatalog(catalog, outputSchemaProfile, {portableToolNames, checkIcons}) };
    return {
      content: [{ type: 'text', text: JSON.stringify(result) }],
      structuredContent: result,
    };
  },
);

await server.connect(new StdioServerTransport());
