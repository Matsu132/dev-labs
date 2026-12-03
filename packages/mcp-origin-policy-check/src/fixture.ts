import { evaluate } from './index.js';

const domain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+invalid(?::[0-9]{1,5})?$/i;
const host = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 259 && domain.test(value) && !/\s/.test(value);
const origin = (value: unknown): value is string =>
  typeof value === 'string' && /^https?:\/\//.test(value) && host(value.replace(/^https?:\/\//, ''));
const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const keys = (v: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(v).every(key => allowed.includes(key));
const list = (v: unknown, entry: (value: unknown) => value is string): v is string[] =>
  Array.isArray(v) && v.length <= 128 && v.every(entry);

type Group = 'hosts' | 'origins';
type Finding = { code: 'UNEXPECTED_DECISION' | 'UNEXPECTED_DENIAL_REASON'; index: number } |
  { code: 'DUPLICATE_ALLOWLIST_ENTRY'; group: Group; index: number };

function appendDuplicates(findings: Finding[], entries: readonly string[], group: Group) {
  const seen = new Set<string>();
  entries.forEach((entry, index) => {
    const key = group === 'hosts' ? entry.toLowerCase() : entry;
    if (seen.has(key)) findings.push({ code: 'DUPLICATE_ALLOWLIST_ENTRY', group, index });
    else seen.add(key);
  });
}

type Result = { exit: 2; report: { code: 'INVALID_FIXTURE'; index?: number } } |
  { exit: 0 | 1; report: { findings: Finding[] } };

const invalid = (index?: number): Result =>
  ({ exit: 2, report: index === undefined ? { code: 'INVALID_FIXTURE' } : { code: 'INVALID_FIXTURE', index } });

export function runFixture(input: unknown, { lintDuplicates = false }: { lintDuplicates?: boolean } = {}): Result {
  if (!record(input) || !keys(input, ['policy', 'cases'])) return invalid();
  const { policy, cases } = input;
  if (!record(policy) || !keys(policy, ['hosts', 'origins']) ||
      !list(policy.hosts, host) || policy.hosts.length === 0 || !list(policy.origins, origin) ||
      !Array.isArray(cases) || cases.length < 1 || cases.length > 128) return invalid();

  const allowlist = { hosts: policy.hosts, origins: policy.origins };
  const findings: Finding[] = [];
  try {
    for (let index = 0; index < cases.length; index++) {
      const entry: unknown = cases[index];
      if (!record(entry) || !keys(entry, ['host', 'origin', 'expected', 'expectedReason']) ||
          ('host' in entry && !host(entry.host)) || ('origin' in entry && !origin(entry.origin)) ||
          (entry.expected !== 'allow' && entry.expected !== 'deny') ||
          ('expectedReason' in entry && (entry.expected !== 'deny' ||
            (entry.expectedReason !== 'host' && entry.expectedReason !== 'origin')))) return invalid(index);
      const decision = evaluate(allowlist, {
        host: typeof entry.host === 'string' ? entry.host : undefined,
        origin: typeof entry.origin === 'string' ? entry.origin : undefined,
      });
      if (decision.allowed !== (entry.expected === 'allow')) {
        findings.push({ code: 'UNEXPECTED_DECISION', index });
      } else if (!decision.allowed && 'expectedReason' in entry && entry.expectedReason !== decision.reason) {
        findings.push({ code: 'UNEXPECTED_DENIAL_REASON', index });
      }
    }
  } catch {
    // The evaluator rejects malformed allowlists, including noncanonical origins.
    return invalid();
  }
  if (lintDuplicates) {
    appendDuplicates(findings, allowlist.hosts, 'hosts');
    appendDuplicates(findings, allowlist.origins, 'origins');
  }
  return { exit: findings.length ? 1 : 0, report: { findings } };
}
