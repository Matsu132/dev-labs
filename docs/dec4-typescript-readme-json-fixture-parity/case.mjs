import {isDeepStrictEqual} from 'node:util';
const label='<!-- fixture: sample-report -->';
export function compare(markdown, fixture) {
 const lines=markdown.split(/\r?\n/);
 const markers=lines.flatMap((line,i)=>line===label?[i]:[]);
 if(markers.length!==1) return 'MARKER_UNCONFIRMED';
 const index=markers[0]+1;
 if(lines[index]!=='```json') return 'FENCE_UNCONFIRMED';
 const end=lines.indexOf('```',index+1);
 if(end<0) return 'FENCE_UNCONFIRMED';
 let example;
 try{example=JSON.parse(lines.slice(index+1,end).join('\n'));}
 catch{return 'INVALID_JSON';}
 return isDeepStrictEqual(example,fixture)?'MATCH':'DIFFERENT';
}
