// A deliberately partial offline measurement, not Registry acceptance.
const REGISTRY_RECORD_LIMIT = 128 * 1024;
const REGISTRY_NESTED_STRING_LIMIT = 4 * 1024;
const groups = [
  ['packages', 'identifier'],
  ['packages', 'runtimeHint'],
  ['remotes', 'url'],
];
const counts = value => ({codePoints: [...value].length, utf8Bytes: Buffer.byteLength(value, 'utf8')});
const MAX_REPORTED_FIELDS = 64;

export function measureSubmission(value, inputBytes) {
  const coveredFields = [];
  let omittedFields = 0;
  for (const [group, field] of groups) {
    if (!Array.isArray(value?.[group])) continue;
    value[group].forEach((item, index) => {
      if (item === null || typeof item !== 'object' || Array.isArray(item) || typeof item[field] !== 'string') return;
      if (coveredFields.length >= MAX_REPORTED_FIELDS) { omittedFields += 1; return; }
      const count = counts(item[field]);
      // Only bounded constant schema selectors and integer indexes are included.
      coveredFields.push({group, field, index, ...count,
        overLimit: count.utf8Bytes > REGISTRY_NESTED_STRING_LIMIT});
    });
  }
  let utf8Bytes = null;
  try { utf8Bytes = Buffer.byteLength(JSON.stringify(value), 'utf8'); } catch { /* Not representable by the local serializer. */ }
  return {
    inputBytes,
    compactJsonEstimate: {utf8Bytes,
      registryLimitBytes: REGISTRY_RECORD_LIMIT},
    nestedStringLimitBytes: REGISTRY_NESTED_STRING_LIMIT,
    coveredFields,
    omittedFields,
    registryAcceptance: 'not-checked',
  };
}
