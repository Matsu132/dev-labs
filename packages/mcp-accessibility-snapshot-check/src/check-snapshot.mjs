const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const has=(value,key)=>Object.hasOwn(value,key);
const only=(value,keys)=>Object.keys(value).every(key=>keys.includes(key));
const nameRequired=new Set(['button','link','textbox','checkbox']);
const hardNodeLimit=2048;
const hardDepthLimit=64;
const maxRequiredRefs=256;
const reference=value=>typeof value==='string'&&value===value.trim()&&/^[a-z]{0,3}[0-9]{1,8}(?:_[0-9]{1,8})?$/.test(value);
const validRole=value=>typeof value==='string'&&value===value.trim()&&/^[a-z][a-z0-9-]{0,31}$/.test(value);

function inspectStep(step,maxNodes){
 if(!record(step)||!only(step,['nodes','requiredRefs'])||!Array.isArray(step.nodes)||
    step.nodes.length>hardNodeLimit)return [{code:'INVALID_STEP'}];
 const required=has(step,'requiredRefs')?step.requiredRefs:[];
 if(!Array.isArray(required)||required.length>maxRequiredRefs||!required.every(reference)||
    new Set(required).size!==required.length)return [{code:'INVALID_STEP'}];

 const stack=step.nodes.map(value=>({value,depth:1})).reverse();
 const refs=new Map();
 const findings=[];
 let count=0;
 while(stack.length){
  const {value,depth}=stack.pop();
  const node=count++;
  if(count>hardNodeLimit||depth>hardDepthLimit)return [{code:'INVALID_STEP_LIMIT'}];
  if(!record(value)||!only(value,['role','name','ref','children'])||!validRole(value.role)||
     (has(value,'name')&&(typeof value.name!=='string'||value.name.length>512))||
     (has(value,'ref')&&!reference(value.ref))||
     (has(value,'children')&&(!Array.isArray(value.children)||value.children.length>hardNodeLimit))){
   return [{code:'INVALID_NODE',node}];
  }
  if(has(value,'ref')){
   const firstNode=refs.get(value.ref);
   if(firstNode!==undefined)findings.push({code:'DUPLICATE_REFERENCE',node,firstNode,ref:value.ref});
   else refs.set(value.ref,node);
  }
  if(nameRequired.has(value.role)&&(!has(value,'name')||value.name.trim()==='')){
   findings.push({code:'EMPTY_INTERACTIVE_NAME',node,...(has(value,'ref')?{ref:value.ref}:{})});
  }
  const children=value.children??[];
  if(count+stack.length+children.length>hardNodeLimit)return [{code:'INVALID_STEP_LIMIT'}];
  for(let index=children.length-1;index>=0;index--){
   stack.push({value:children[index],depth:depth+1});
  }
 }
 if(count>maxNodes)findings.push({code:'NODE_BUDGET_EXCEEDED',count});
 for(const ref of required){
  if(!refs.has(ref))findings.push({code:'MISSING_REQUIRED_REFERENCE',ref});
 }
 return findings;
}

/** Check one or two saved normalized snapshot trees; never read or render HTML. */
export function checkSnapshot(input){
 if(!record(input)||!only(input,['maxNodes','steps'])||!Number.isSafeInteger(input.maxNodes)||
    input.maxNodes<0||input.maxNodes>hardNodeLimit||!Array.isArray(input.steps)||
    input.steps.length<1||input.steps.length>2)return {exit:2,findings:[{code:'INVALID_FIXTURE'}]};
 const findings=input.steps.flatMap((value,step)=>
  inspectStep(value,input.maxNodes).map(finding=>({...finding,step})));
 const exit=findings.some(({code})=>code.startsWith('INVALID_'))?2:findings.length?1:0;
 return {exit,findings};
}
