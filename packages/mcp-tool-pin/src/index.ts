import {createHash} from 'node:crypto';
type Json = null | boolean | number | string | Json[] | {[key:string]:Json};
function canonical(value:Json):string {
 if(typeof value==='number' && !Number.isFinite(value))throw new TypeError('Tool declaration contains a non-finite number');
 if(value===null || typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
}
export type ToolPin={server:string;name:string;digest:string};
/** Pin the entire JSON tool declaration, not just its name or annotations. */
export function pinTool(server:string,tool:Json):ToolPin {
 if(!server || !tool || typeof tool!=='object'||Array.isArray(tool)||typeof tool.name!=='string'||!tool.name)throw new Error('Invalid tool identity');
 return {server,name:tool.name,digest:createHash('sha256').update(canonical([server,tool])).digest('hex')};
}
/** Exact server identity and declaration must match an independently approved pin. */
export function matchesPin(pin:ToolPin,server:string,tool:Json):boolean {
 const actual=pinTool(server,tool);
 return pin.server===actual.server&&pin.name===actual.name&&pin.digest===actual.digest;
}

const changeFields=[
 ['name','tool_identity'],
 ['description','description'],
 ['inputSchema','input_schema'],
 ['outputSchema','output_schema'],
 ['annotations','annotations'],
] as const;
export type PinChangeCategory=typeof changeFields[number][1]|'other';
export type PinChangeReport=
 | {status:'match'}
 | {status:'baseline_mismatch'}
 | {status:'invalid_candidate'}
 | {status:'changed';categories:PinChangeCategory[]};
type ToolDeclaration=Record<string,Json>;

/** Compare only after verifying the trusted baseline; never return declaration data. */
export function explainPinChange(pin:ToolPin,previous:Json,candidate:Json):PinChangeReport {
 try {
  if(!matchesPin(pin,pin.server,previous))return {status:'baseline_mismatch'};
 } catch {
  return {status:'baseline_mismatch'};
 }
 try {
  if(matchesPin(pin,pin.server,candidate))return {status:'match'};
 } catch {
  return {status:'invalid_candidate'};
 }

 // A successful pin calculation established both are named JSON objects.
 const before=previous as ToolDeclaration;
 const after=candidate as ToolDeclaration;
 const differs=(key:string):boolean=>{
  const beforeHas=Object.hasOwn(before,key);
  const afterHas=Object.hasOwn(after,key);
  return beforeHas!==afterHas||(beforeHas&&canonical(before[key])!==canonical(after[key]));
 };
 const categories:PinChangeCategory[]=[];
 for(const [field,category] of changeFields){
  if(differs(field))categories.push(category);
 }
 const known=new Set<string>(changeFields.map(([key])=>key));
 const other=new Set([...Object.keys(before),...Object.keys(after)]);
 if([...other].some(key=>!known.has(key)&&differs(key)))categories.push('other');
 return {status:'changed',categories};
}
