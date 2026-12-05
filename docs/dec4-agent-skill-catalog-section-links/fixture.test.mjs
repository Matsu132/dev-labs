import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const html=readFileSync(new URL('./catalog.html',import.meta.url),'utf8');
const expected=[["start","まず、何を確かめたい？"],["updates","最近追加したツールとガイド"],["packages","パッケージ"],["skills","エージェント向けスキル"],["workflow-guides","開発フローのガイド"]];
test('the skip link is the first anchor and lands at main',()=>{
 assert.match(html,/<a href="#main">本文へ移動<\/a>/u);
 assert.ok(html.indexOf('href="#main"')<html.indexOf('<nav'));
 assert.match(html,/<main id="main" tabindex="-1">/u);
});
for(const [id,title] of expected)test(id,()=>{
 assert.ok(html.includes('<a href="#'+id+'-title">'+title+'</a>'));
 assert.ok(html.includes('<section id="'+id+'" aria-labelledby="'+id+'-title">'));
 assert.ok(html.includes('<h2 id="'+id+'-title" tabindex="-1">'+title+'</h2>'));
});
