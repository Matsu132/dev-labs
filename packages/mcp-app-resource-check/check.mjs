export const MAX_FILE_BYTES = 1_048_576;
const MAX_ROWS = 1000;
const PROFILE = 'text/html;profile=mcp-app';
const object = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const own = (value, key) => object(value) && Object.hasOwn(value, key);
const uiUri = value => typeof value === 'string' && value.startsWith('ui://') &&
  value.length > 5 && !/\s/.test(value);
const appResource = row => object(row) && (
  (typeof row.uri === 'string' && row.uri.startsWith('ui://')) ||
  row.mimeType === PROFILE || own(row._meta, 'ui')
);

function sourceShape(raw) {
  if (typeof raw !== 'string' || !raw || raw !== raw.trim()) return 'invalid';
  // Only this declared field feeds script-src in the extension's illustrative host mapping.
  if (raw === '*' || /^https?:$/i.test(raw) || /^https?:\/\/\*(?::(?:\*|\d+))?\/?$/i.test(raw)) return 'unrestricted';
  if (!/^https?:\/\/[^/?#]+\/?$/i.test(raw) || /\s|\\/.test(raw)) return 'invalid';
  // Scoped wildcard subdomains are explicitly supported. Use a synthetic label for local URL syntax only.
  const candidate = raw.replace(/^(https?:\/\/)\*\./i, '$1placeholder.');
  if (!URL.canParse(candidate) || candidate.includes('*')) return 'invalid';
  const url = new URL(candidate);
  return url.hostname && url.pathname === '/' && !url.username && !url.password &&
    !raw.includes('?') && !raw.includes('#') ? 'origin' : 'invalid';
}

function checkCsp(row, path, add) {
  if (!own(row._meta, 'ui')) return;
  const ui = row._meta.ui;
  const metadata = path + '/_meta/ui';
  if (!object(ui)) { add('UI_META_OBJECT', metadata); return; }
  if (!own(ui, 'csp')) return;
  const cspPath = metadata + '/csp';
  if (!object(ui.csp)) { add('UI_CSP_OBJECT', cspPath); return; }
  if (!own(ui.csp, 'resourceDomains')) return;
  const sources = ui.csp.resourceDomains;
  const domainsPath = cspPath + '/resourceDomains';
  if (!Array.isArray(sources) || sources.length > MAX_ROWS) { add('UI_RESOURCE_DOMAINS_ARRAY', domainsPath); return; }
  for (const [i, source] of sources.entries()) {
    const shape = sourceShape(source);
    if (shape === 'unrestricted') add('UI_UNRESTRICTED_RESOURCE_SOURCE', domainsPath + '/' + i);
    else if (shape === 'invalid') add('UI_RESOURCE_SOURCE_ORIGIN', domainsPath + '/' + i);
  }
}

export function checkAppsFixture(fixture) {
  if (!object(fixture)) return [{code:'FIXTURE_OBJECT',path:''}];
  const findings = [];
  const add = (code, path) => findings.push({code,path});
  if (!own(fixture,'resources') && !own(fixture,'contents')) add('RESOURCE_COLLECTION_REQUIRED','');
  const declared = new Set();
  for (const collection of ['resources','contents']) {
    if (!own(fixture,collection)) continue;
    const rows = fixture[collection];
    const base = '/' + collection;
    if (!Array.isArray(rows) || rows.length > MAX_ROWS) { add('RESOURCE_COLLECTION_ARRAY',base); continue; }
    const groups = new Map();
    for (const [i,row] of rows.entries()) {
      const path = base + '/' + i;
      if (!object(row)) { add('RESOURCE_OBJECT',path); continue; }
      const app = appResource(row);
      if (typeof row.uri === 'string' && row.uri.trim()) {
        const previous = groups.get(row.uri);
        if (previous) {
          if (app || previous.app) add('UI_RESOURCE_URI_COLLISION',path + '/uri');
          previous.app ||= app;
        } else groups.set(row.uri,{app});
      }
      if (!app) continue;
      if (!uiUri(row.uri)) add('UI_RESOURCE_URI',path + '/uri');
      else declared.add(row.uri);
      if (row.mimeType !== PROFILE) add('UI_RESOURCE_MIME',path + '/mimeType');
      checkCsp(row,path,add);
    }
  }

  if (!own(fixture,'tools')) return findings;
  if (!Array.isArray(fixture.tools) || fixture.tools.length > MAX_ROWS) {
    add('TOOLS_ARRAY','/tools');
    return findings;
  }
  for (const [i,tool] of fixture.tools.entries()) {
    if (!object(tool)) { add('TOOL_OBJECT','/tools/' + i); continue; }
    const metadata = tool._meta;
    const modern = own(metadata?.ui,'resourceUri');
    const legacy = own(metadata,'ui/resourceUri');
    if (!modern && !legacy) continue;
    const path = '/tools/' + i + '/_meta/' + (modern ? 'ui/resourceUri' : 'ui~1resourceUri');
    const uri = modern ? metadata.ui.resourceUri : metadata['ui/resourceUri'];
    if (!uiUri(uri)) add('TOOL_UI_RESOURCE_URI',path);
    else if (!declared.has(uri)) add('TOOL_UI_RESOURCE_UNDECLARED',path);
  }
  return findings;
}
