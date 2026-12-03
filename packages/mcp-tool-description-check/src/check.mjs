const label = /^[A-Za-z0-9_.-]{1,128}$/;
const cue = /\b(?:when|whenever|use (?:it |this (?:tool )?)?for|use (?:it |this (?:tool )?)?to|useful (?:for|when)|ideal for|best (?:for|when))\b/iu;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const own = (value, key) => Object.hasOwn(value, key) ? value[key] : undefined;

function descriptionKey(description) {
  return description.toLowerCase().replace(/\s+/gu, ' ').trim();
}

function ownNameSignature(normalized, name) {
  const escaped = name.toLowerCase().replace(/[.]/gu, '\\.');
  const standalone = new RegExp('(?<![a-z0-9_.-])' + escaped + '(?![a-z0-9_-]|\\.[a-z0-9_.-])', 'gu');
  return JSON.stringify(normalized.split(standalone));
}

export function lintDescriptions(catalog) {
  if (!isRecord(catalog) || !Array.isArray(own(catalog, 'tools')) || catalog.tools.length > 1_000) {
    throw new TypeError('Invalid tool catalog');
  }
  const report = [];
  const exact = new Map();
  const signatures = new Map();
  const rows = [];
  for (const [index, tool] of catalog.tools.entries()) {
    if (!isRecord(tool)) throw new TypeError('Invalid tool entry');
    const name = own(tool, 'name');
    if (typeof name !== 'string' || !label.test(name)) throw new TypeError('Invalid tool name');
    const rawDescription = own(tool, 'description');
    const description = typeof rawDescription === 'string' ? rawDescription.trim() : '';
    const size = Array.from(description).length;
    const codes = [];
    if (size === 0) codes.push('MISSING_TOOL_DESCRIPTION');
    else {
      if (size < 24) codes.push('SHORT_TOOL_DESCRIPTION');
      if (!cue.test(description)) codes.push('NO_USAGE_CUE');
      if (size > 1024) codes.push('LONG_TOOL_DESCRIPTION');
      const normalized = descriptionKey(description);
      const signature = ownNameSignature(normalized, name);
      rows[index] = [normalized, signature];
      for (const [groups, key] of [[exact, normalized], [signatures, signature]]) {
        const group = groups.get(key) ?? new Set();
        group.add(name);
        groups.set(key, group);
      }
    }
    const schema = own(tool, 'inputSchema');
    const properties = isRecord(schema) && own(schema, 'properties');
    if (isRecord(properties) && Object.values(properties).some(property =>
      isRecord(property) && (typeof own(property, 'description') !== 'string' || !property.description.trim())
    )) codes.push('UNDOCUMENTED_PARAMETER');
    report.push({ name, codes });
  }
  return report.flatMap(({ name, codes }, index) => {
    const [normalized, signature] = rows[index] ?? [];
    if (exact.get(normalized)?.size > 1 || signatures.get(signature)?.size > 1) {
      codes.push('NEAR_DUPLICATE_DESCRIPTION');
    }
    return codes.map(code => ({ name, code }));
  });
}
