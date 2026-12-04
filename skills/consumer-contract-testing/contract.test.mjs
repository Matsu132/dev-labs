import assert from 'node:assert/strict';
import test from 'node:test';

const request = Object.freeze({ reportId: 'demo' });
const consumerSample = Object.freeze({ title: 'Weather summary' });

function verifyContract(response) {
  assert.ok(Object.hasOwn(response, 'title'), 'summary card requires title');
  assert.equal(typeof response.title, 'string', 'title must be a string');
  assert.ok(response.title.trim().length > 0, 'title must not be blank');
}

function renderCard(loadReport) {
  const response = loadReport(request);
  const title = response.title.trim();
  return title ? `Report: ${title}` : 'Report unavailable';
}

function provideReport({ reportId }, state) {
  assert.equal(reportId, 'demo');
  return { id: reportId, ...state };
}

function matchesDeclaredShape(response) {
  return typeof response.id === 'string'
    && (!Object.hasOwn(response, 'title') || typeof response.title === 'string');
}

test('consumer renders a synthetic response and requests the expected report', () => {
  const text = renderCard((input) => {
    assert.deepEqual(input, { reportId: 'demo' });
    return consumerSample;
  });
  assert.equal(text, 'Report: Weather summary');
});

test('provider baseline and unused additions meet the same contract', () => {
  for (const state of [
    { title: 'Local forecast' },
    { title: 'Local forecast', subtitle: 'Today' },
  ]) {
    const response = provideReport(request, state);
    assert.equal(matchesDeclaredShape(response), true);
    verifyContract(response);
    assert.equal(renderCard(() => response), 'Report: Local forecast');
  }
});

test('provider can match the declared shape but miss a required consumer field', () => {
  const response = provideReport(request, {});
  assert.equal(matchesDeclaredShape(response), true);
  assert.throws(() => verifyContract(response), /summary card requires title/);
});

test('consumer requirement also rejects wrong type and blank values', () => {
  assert.throws(() => verifyContract(provideReport(request, { title: 3 })), /must be a string/);
  assert.throws(() => verifyContract(provideReport(request, { title: ' ' })), /must not be blank/);
});
