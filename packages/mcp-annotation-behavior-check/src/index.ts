import {isDeepStrictEqual} from 'node:util';
type State = Record<string, unknown>;
const record = (v:unknown): v is State => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const prototype:unknown=Object.getPrototypeOf(v);
  return prototype===Object.prototype || prototype===null;
};
const maxRepeats=32;
function repeatStates(input:State):State[]|undefined {
  const hasSingle=Object.hasOwn(input,'afterRepeat');
  const hasSequence=Object.hasOwn(input,'afterRepeats');
  if(hasSingle&&hasSequence)return;
  if(hasSingle)return record(input.afterRepeat)?[input.afterRepeat]:undefined;
  if(!hasSequence)return [];
  const snapshots=input.afterRepeats;
  if(!Array.isArray(snapshots)||snapshots.length<1||snapshots.length>maxRepeats)return;
  const repeats:State[]=[];
  for(const snapshot of snapshots as unknown[]){
    if(!record(snapshot))return;
    repeats.push(snapshot);
  }
  return repeats;
}

function preservesResources(previous:State,next:State):boolean {
  return Object.keys(previous).every(key=>Object.hasOwn(next,key)&&isDeepStrictEqual(previous[key],next[key]));
}
function isAdditive(before:State,states:State[]):boolean {
  let previous=before;
  for(const state of states){
    if(!preservesResources(previous,state))return false;
    previous=state;
  }
  return true;
}

export type Finding = {severity:'error'|'warning';code:string};
export function checkBehavior(input:unknown): Finding[] {
  if (!record(input) || !record(input.annotations) || !record(input.before) || !record(input.after)) return [{severity:'error',code:'INVALID_FIXTURE'}];
  const {annotations:a,before,after}=input;
  const repeats=repeatStates(input);
  if (repeats===undefined || ['readOnlyHint','destructiveHint','idempotentHint','openWorldHint'].some(k=>Object.hasOwn(a,k)&&typeof a[k]!=='boolean')) return [{severity:'error',code:'INVALID_FIXTURE'}];
  const out:Finding[]=[];
  if (a.readOnlyHint===true) {
    if (!isDeepStrictEqual(before,after) || repeats.some(state=>!isDeepStrictEqual(after,state))) out.push({severity:'error',code:'READ_ONLY_MUTATION'});
  } else {
    if (a.destructiveHint===false && !isAdditive(before,[after,...repeats])) out.push({severity:'error',code:'NON_ADDITIVE_CHANGE'});
    if (a.idempotentHint===true) {
      if (repeats.length===0) out.push({severity:'warning',code:'REPEAT_NOT_OBSERVED'});
      else if (repeats.some(state=>!isDeepStrictEqual(after,state))) out.push({severity:'error',code:'NON_IDEMPOTENT_CHANGE'});
    }
  }
  if (!Object.hasOwn(a,'readOnlyHint')) out.push({severity:'warning',code:'READ_ONLY_UNSPECIFIED'});
  return out;
}
