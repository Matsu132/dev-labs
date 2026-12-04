export function interpret(summary) {
  if (![summary.ok, summary.errors, summary.toolErrors].every((count) => Number.isSafeInteger(count) && count >= 0)) throw new Error('invalid saved count');
  const failed = summary.errors + summary.toolErrors;
  if (!Number.isSafeInteger(failed)) throw new Error('invalid saved count');
  const p99 = summary.latencyMs?.p99 ?? null;
  if (summary.ok ? typeof p99 !== 'number' || !Number.isFinite(p99) || p99 < 0 : summary.latencyMs !== null) throw new Error('invalid saved latency');
  return { successful: summary.ok, failed, successP99Ms: p99 };
}