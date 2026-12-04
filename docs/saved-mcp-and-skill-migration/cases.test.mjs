import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

test('literal resources and templates do not use interchangeable identity fields', () => {
  const missing = cases.resources.map(({kind, ...fields}) => {
    const required = ['name', kind === 'template' ? 'uriTemplate' : 'uri'];
    return required.filter(field => !Object.hasOwn(fields, field));
  });
  assert.deepEqual(missing, [[], [], ['name'], ['uriTemplate']]);
});

test('a cross-process observation must match the change and the registered stream', () => {
  const {change, from, streams, recipients, observations} = cases.subscriptions;
  assert.equal(new Set(streams.map(s => s.process)).size, 2);
  assert.notEqual(from, streams[1].process);
  const observationsByStream = streams.map(({id, process}) => {
    if (!recipients.includes(id)) return 'outside-recipient-set';
    return observations.some(o => o.change === change && o.stream === id && o.process === process)
      ? 'observed' : 'not-observed';
  });
  assert.deepEqual(observationsByStream, ['observed', 'not-observed', 'outside-recipient-set']);
});

test('a fork declaration and enabled saved setting do not prove execution', () => {
  const rows = cases.skills.map(({frontmatter, settings, execution}) => ({
    mode: frontmatter.context === 'fork' ? 'fork-requested' : 'default',
    setting: settings['github.copilot.chat.skillTool.enabled'] === true ? 'recorded-enabled' : 'unrecorded',
    execution: execution === true ? 'observed' : 'unobserved',
  }));
  assert.deepEqual(rows, [
    {mode: 'default', setting: 'unrecorded', execution: 'unobserved'},
    {mode: 'fork-requested', setting: 'unrecorded', execution: 'unobserved'},
    {mode: 'fork-requested', setting: 'recorded-enabled', execution: 'unobserved'},
  ]);
});
