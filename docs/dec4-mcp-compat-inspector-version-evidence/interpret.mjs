const modes = ['web', 'cli', 'tui'];
export function interpret(evidence) {
  if (!evidence || typeof evidence !== 'object' || Array.isArray(evidence)
    || Object.keys(evidence).some((mode) => !modes.includes(mode))) throw new Error('invalid saved version evidence');
  const recorded = modes.filter((mode) => Object.hasOwn(evidence, mode));
  if (recorded.some((mode) => typeof evidence[mode] !== 'string' || !/^[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?(?![\s\S])/.test(evidence[mode]))) throw new Error('invalid saved version evidence');
  const missing = modes.filter((mode) => !recorded.includes(mode));
  const unique = new Set(recorded.map((mode) => evidence[mode]));
  return { versionEvidence: unique.size > 1 ? 'mismatch' : missing.length ? 'incomplete' : 'match',
    missing, connection: 'unverified' };
}