import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const entry = source('index.html');
const destinations = [
  ['mcp-first-run.html', '保存例を使ったMCP入門', 'docs/mcp-first-run/README.md'],
  ['skill-index.html', '作業別のAgent Skill一覧', 'skills/README.md'],
];
const withNoStylesheet = html => html.replace(/<link[^>]+rel="stylesheet"[^>]*>/u, '');

test('the unstyled source has meaningful native links in task and heading order', () => {
  const html = withNoStylesheet(entry);
  assert.match(html, /<html lang="ja">/u);
  assert.match(html, /<nav aria-labelledby="choices">/u);
  assert.match(html, /<h2 id="choices">最初にやりたいこと<\/h2>/u);
  assert.deepEqual([...html.matchAll(/<h([1-6])\b/gu)].map(match => match[1]), ['1', '2', '3', '3']);
  assert.deepEqual([...html.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/gu)].map(match => match.slice(1)),
    destinations.map(([file, purpose]) => [file, purpose + 'を開く']));
});

test('the local destinations match their labels and explain the next step', () => {
  for (const [file, purpose, actualGuide] of destinations) {
    const html = withNoStylesheet(source(file));
    assert.ok(html.includes('<h1>' + purpose + '</h1>'));
    assert.ok(html.includes('<code>' + actualGuide + '</code>'));
    assert.match(html, /<a href="index.html">目的から始めるページに戻る<\/a>/u);
    assert.match(html, /width=device-width/u);
  }
});

test('the static fixture needs no scripts, external assets, or custom focus order', () => {
  for (const file of ['index.html', ...destinations.map(([name]) => name)]) {
    const html = source(file);
    assert.doesNotMatch(html, /<(?:script|iframe)\b|\btabindex=|https?:\/\//iu);
    assert.match(html, /<link rel="stylesheet" href="sample\.css">/u);
  }
  const css = source('sample.css');
  assert.match(css, /a:focus-visible\s*\{[^}]+outline:/u);
  assert.match(css, /@media \(max-width: 34rem\)\s*\{\s*\.choices\s*\{\s*grid-template-columns:\s*1fr/u);
});
