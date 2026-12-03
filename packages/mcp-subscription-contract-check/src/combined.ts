import {checkSubscription} from './index.js';
import {checkSubscriptionTrace} from './trace.js';

type Report={exit:0|1|2;findings:{code:string;row:number|null}[]};
const record=(value:unknown):value is Record<string,unknown>=>
  typeof value==='object'&&value!==null&&!Array.isArray(value);
const invalid=():Report=>({exit:2,findings:[{code:'INVALID_FIXTURE',row:null}]});
const boundedFilter=(value:unknown):boolean=>{
  if(!record(value))return false;
  const entries=value.resourceSubscriptions;
  return entries===undefined||(Array.isArray(entries)&&entries.length<=256&&
    entries.every((entry:unknown)=>typeof entry==='string'&&entry.length<=2048));
};

/** Compose the two existing single-subscription checks over one local fixture. */
export function checkCombinedSubscription(input:unknown):Report{
  if(!record(input)||!Array.isArray(input.rows)||input.rows.length>2048||
    (typeof input.requestId==='string'&&input.requestId.length>128)||
    !boundedFilter(input.requested)||!boundedFilter(input.honored))return invalid();

  const grants=checkSubscription(input);
  if(grants.some(({code})=>code==='INVALID_FIXTURE'))return invalid();
  const trace=checkSubscriptionTrace(input,true);
  const malformed=trace.filter(({code})=>code.startsWith('INVALID_')||code==='UNSUPPORTED_EVENT_TYPE');
  if(malformed.length)return {exit:2,findings:malformed};

  const grantCodes=[...new Set(grants.map(({code})=>code))];
  return {
    exit:grants.some(({severity})=>severity==='error')||trace.length>0?1:0,
    findings:[...grantCodes.map(code=>({code,row:null})),...trace],
  };
}
