import { runFixture } from './fixture.js';

type Comparison = { exit: 0 | 1; report: { caseCount: number; changedIndexes: number[] } } |
  { exit: 2; report: { code: 'INVALID_FIXTURE' } };
const invalid = (): Comparison => ({ exit: 2, report: { code: 'INVALID_FIXTURE' } });

export function compareFixtures(baseline: unknown, proposedPolicy: unknown): Comparison {
  if (typeof baseline !== 'object' || baseline === null || !('cases' in baseline) ||
      !('policy' in baseline) || !Array.isArray(baseline.cases) ||
      runFixture(baseline).exit === 2) return invalid();

  // A case evaluated against "allow" reports exactly when it was denied.
  // The normal runner validates both policies and reuses the pure evaluator.
  const cases = baseline.cases.map(({ host, origin }) => ({
    ...(host === undefined ? {} : { host }),
    ...(origin === undefined ? {} : { origin }),
    expected: 'allow',
  }));
  const baselineResult = runFixture({ policy: baseline.policy, cases });
  const proposedResult = runFixture({ policy: proposedPolicy, cases });
  if (baselineResult.exit === 2 || proposedResult.exit === 2) return invalid();
  const oldDenials = new Set(baselineResult.report.findings.map(finding => finding.index));
  const newDenials = new Set(proposedResult.report.findings.map(finding => finding.index));
  const changedIndexes = cases.flatMap((_, index) => oldDenials.has(index) === newDenials.has(index) ? [] : [index]);

  return { exit: changedIndexes.length ? 1 : 0, report: { caseCount: cases.length, changedIndexes } };
}
