const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const optionalLabel=value=>value===undefined||
  typeof value==='string'&&!!value.trim()&&value.length<=128&&!/[\u0000-\u001f\u007f]/u.test(value);
const readField=(metadata,key)=>Object.hasOwn(metadata,key)?metadata[key]:undefined;

export function readConditions(value){
  if(!record(value)||!record(value.metadata))throw Error('Expected saved metadata object');
  const metadata=value.metadata;
  const executor=readField(metadata,'executor_model');
  const analyzer=readField(metadata,'analyzer_model');
  const fixtureRevision=readField(metadata,'fixture_revision');
  const runs=readField(metadata,'runs_per_configuration');
  const ids=readField(metadata,'evals_run');
  if(![executor,analyzer,fixtureRevision].every(optionalLabel)||
     (runs!==undefined&&(!Number.isSafeInteger(runs)||runs<0))||
     (ids!==undefined&&(!Array.isArray(ids)||ids.length>128||
       !ids.every(Number.isSafeInteger)||new Set(ids).size!==ids.length)))throw Error('Invalid condition metadata');
  const selection=ids===undefined?undefined:JSON.stringify([...ids].sort((a,b)=>a<b?-1:a>b?1:0));
  return {executor,analyzer,fixtureRevision,runs,selection};
}

function state(a,b){
  if(a===undefined)return b===undefined?'UNRECORDED_ON_BOTH':'MISSING_BEFORE';
  if(b===undefined)return 'MISSING_AFTER';
  return a===b?'MATCH':'CHANGED';
}

export function compare(before,after){
  const rows=[
    ['executorRole',before.executor,after.executor],
    ['analyzerRole',before.analyzer,after.analyzer],
    ['trialCaseSelection',before.selection,after.selection],
    ['trialsPerConfiguration',before.runs,after.runs],
    ['fixtureRevision',before.fixtureRevision,after.fixtureRevision],
  ];
  return rows.map(([field,a,b])=>({field,status:state(a,b)}));
}
