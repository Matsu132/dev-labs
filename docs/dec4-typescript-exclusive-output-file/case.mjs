import {writeFileSync} from 'node:fs';
export function writeNew(path, text) {
 writeFileSync(path,text,{encoding:'utf8',flag:'wx'});
}
