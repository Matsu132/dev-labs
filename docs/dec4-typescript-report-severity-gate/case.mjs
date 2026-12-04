export function view(level, policy) {
 if(!['warning','error','note'].includes(level)) return { gate:'unknown' };
 if(!['strict','advisory'].includes(policy)) return {level,gate:'unknown'};
 return {level,gate:level==='error'||(level==='warning'&&policy==='strict')?'stop':'continue'};
}
