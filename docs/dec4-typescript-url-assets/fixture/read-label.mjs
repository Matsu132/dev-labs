import {readFileSync} from 'node:fs';
const text=readFileSync(new URL('./label.txt',import.meta.url),'utf8');
console.log(text.trim());
