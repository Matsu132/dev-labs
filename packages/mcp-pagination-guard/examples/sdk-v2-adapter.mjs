import { collectCatalog } from '../dist/index.js';

// Inject one raw request per page; the high-level v2 listTools() aggregates.
export function collectV2Tools(request) {
  return collectCatalog(async cursor => {
    const page = await request(cursor === undefined
      ? { method: 'tools/list' }
      : { method: 'tools/list', params: { cursor } });
    return { items: page.tools, nextCursor: page.nextCursor };
  }, tool => tool.name);
}

// Executable example, with an injected mock and no SDK or transport.
if (import.meta.main) {
  const first = { tools: [{ name: 'search' }], nextCursor: '' };
  const last = { tools: [{ name: 'lookup' }] };
  const tools = await collectV2Tools(async message => {
    if (message.method !== 'tools/list') throw new Error('Unexpected method');
    if (!Object.hasOwn(message, 'params')) return first;
    if (message.params.cursor === '') return last;
    throw new Error('Unexpected continuation');
  });
  console.log(JSON.stringify(tools.map(tool => tool.name)));
}
