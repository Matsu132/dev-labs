const plain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const name = (value) => typeof value === 'string' && /^[A-Za-z0-9_.-]{1,128}(?![\s\S])/.test(value);

export function interpret({condition, snapshot} = {}) {
  if (!name(condition) || !plain(snapshot) || snapshot.jsonrpc !== '2.0'
    || !(typeof snapshot.id === 'string' || Number.isSafeInteger(snapshot.id))
    || Object.hasOwn(snapshot, 'error') || !plain(snapshot.result) || snapshot.result.resultType !== 'complete'
    || !Array.isArray(snapshot.result.tools) || snapshot.result.tools.length > 500) return {status: 'invalid-input'};
  const tools = [];
  const seen = new Set();
  for (const [index, row] of snapshot.result.tools.entries()) {
    if (!plain(row) || !Object.hasOwn(row, 'name') || !name(row.name)) return {status: 'invalid-tool', index};
    if (seen.has(row.name)) return {status: 'duplicate-tool-name', index};
    tools.push(row.name);
    seen.add(row.name);
  }
  if (Object.hasOwn(snapshot.result, 'nextCursor')) {
    if (typeof snapshot.result.nextCursor !== 'string' || snapshot.result.nextCursor.length === 0) return {status: 'invalid-cursor'};
    return {status: 'partial-page', toolCount: tools.length};
  }
  return {status: 'complete', comparisonInput: {condition, tools}};
}
