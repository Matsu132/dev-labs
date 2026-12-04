import {globSync} from 'node:fs';
import {isAbsolute,sep} from 'node:path';
export function cases(cwd) {
 if (!isAbsolute(cwd)) throw new TypeError('Explicit absolute fixture root required.');
 return globSync('cases/**/*.json',{cwd}).map(path=>path.split(sep).join('/')).sort();
}
