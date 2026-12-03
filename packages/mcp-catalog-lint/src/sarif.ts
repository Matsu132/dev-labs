import type {Finding} from './lint.js';

const SCHEMA = 'https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/schemas/sarif-schema-2.1.0.json';

/** Encode stable catalog findings for local SARIF consumers without claiming physical locations. */
export function toSarif(findings: readonly Finding[]) {
  const ruleIds = [...new Set(findings.map(finding => finding.code))].sort();
  return {
    $schema: SCHEMA,
    version: '2.1.0',
    runs: [{
      tool: {driver: {name: 'mcp-catalog-lint', rules: ruleIds.map(id => ({id}))}},
      results: findings.map(finding => ({
        ruleId: finding.code,
        level: 'error',
        message: {text: finding.message},
        locations: [{logicalLocations: [{fullyQualifiedName: finding.path}]}],
      })),
    }],
  };
}
