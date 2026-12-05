import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

function assess({ host, version, surface, provider, frontmatter, control, transition }) {
  const namedRelease = host === 'claude-code' && version === '2.1.337';
  let scope = 'unknown';
  if (namedRelease && ['desktop', 'cloud', 'remote-control'].includes(surface)) {
    if (provider === 'first-party') scope = 'described';
    if (provider === 'third-party') scope = 'outside-release-scope';
  }

  let declaration = 'omitted';
  if (Object.hasOwn(frontmatter, 'background')) {
    if (frontmatter.background === false) {
      declaration = scope === 'described' ? 'keep-in-conversation' : 'explicit-false';
    } else {
      declaration = frontmatter.background === true ? 'explicit-true' : 'invalid-type';
    }
  }

  return {
    declaration,
    scope,
    control: ['visible', 'absent'].includes(control) ? control : 'unobserved',
    transition: ['succeeded', 'failed'].includes(transition) ? transition : 'unobserved',
  };
}

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const { label, record, expected } of cases) {
  test(label, () => assert.deepEqual(assess(record), expected));
}
