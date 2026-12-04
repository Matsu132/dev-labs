import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const read=(p)=>readFileSync(new URL(p,import.meta.url),'utf8');
const html=read('catalog.html'),source=read('filter.js');
const all=[...html.matchAll(/<article data-category="([^"]+)">/gu)].map(x=>x[1]);
test('initial HTML contains all cards and only fixed category links',()=>{
 assert.deepEqual(all,['catalog','result','behavior']);
 assert.deepEqual([...html.matchAll(/href="\?category=([a-z]+)"/gu)].map(x=>x[1]),all);
 assert.ok(html.includes('href="./catalog.html">解除'));
 assert.doesNotMatch(html,/<article[^>]*hidden/u);
});
for(const [search,want] of [['',all],['?category=catalog',['catalog']],['?category=result',['result']],['?category=behavior',['behavior']],['?category=unknown',all],['?category=result&category=behavior',all]])test(search||'no category',()=>{
 const cards=all.map(category=>({dataset:{category},hidden:false}));
 runInNewContext(source,{URLSearchParams,location:{search},document:{querySelectorAll:()=>cards}},{timeout:500});
 assert.deepEqual(cards.filter(x=>!x.hidden).map(x=>x.dataset.category),want);
});
