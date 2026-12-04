import {performance} from 'node:perf_hooks';
const mark=['dev-labs-example-start','dev-labs-example-parsed','dev-labs-example-checked'];
export const names=['dev-labs-example-parse','dev-labs-example-check'];
export function measure(source) {
 try {
  performance.mark(mark[0]);
  const parsed=JSON.parse(source);
  performance.mark(mark[1]);
  const count=parsed.filter(x=>typeof x==='string').length;
  performance.mark(mark[2]);
  const stages=names.map((name,i)=>({name,duration:performance.measure(name,mark[i],mark[i+1]).duration}));
  return {count,stages};
 } finally {
  mark.forEach(name=>performance.clearMarks(name));
  names.forEach(name=>performance.clearMeasures(name));
 }
}
