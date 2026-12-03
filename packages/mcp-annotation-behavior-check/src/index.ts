import {isDeepStrictEqual} from 'node:util';
type State = Record<string, unknown>;
const record = (v:unknown): v is State => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const prototype:unknown=Object.getPrototypeOf(v);
  return prototype===Object.prototype || prototype===null;
};
export type Finding = {severity:'error'|'warning';code:string};
export function checkBehavior(input:unknown): Finding[] {
  if (!record(input) || !record(input.annotations) || !record(input.before) || !record(input.after)) return [{severity:'error',code:'INVALID_FIXTURE'}];
  const {annotations:a,before,after,afterRepeat}=input;
  if (['readOnlyHint','destructiveHint','idempotentHint','openWorldHint'].some(k=>Object.hasOwn(a,k)&&typeof a[k]!=='boolean') || (Object.hasOwn(input,'afterRepeat')&&!record(afterRepeat))) return [{severity:'error',code:'INVALID_FIXTURE'}];
  const out:Finding[]=[];
  if (a.readOnlyHint===true) {
    if (!isDeepStrictEqual(before,after) || (afterRepeat!==undefined&&!isDeepStrictEqual(after,afterRepeat))) out.push({severity:'error',code:'READ_ONLY_MUTATION'});
  } else {
    if (a.destructiveHint===false && (Object.keys(before).some(k=>!Object.hasOwn(after,k)||!isDeepStrictEqual(before[k],after[k])) || (record(afterRepeat)&&Object.keys(after).some(k=>!Object.hasOwn(afterRepeat,k)||!isDeepStrictEqual(after[k],afterRepeat[k]))))) out.push({severity:'error',code:'NON_ADDITIVE_CHANGE'});
    if (a.idempotentHint===true) {
      if (afterRepeat===undefined) out.push({severity:'warning',code:'REPEAT_NOT_OBSERVED'});
      else if (!isDeepStrictEqual(after,afterRepeat)) out.push({severity:'error',code:'NON_IDEMPOTENT_CHANGE'});
    }
  }
  if (!Object.hasOwn(a,'readOnlyHint')) out.push({severity:'warning',code:'READ_ONLY_UNSPECIFIED'});
  return out;
}
