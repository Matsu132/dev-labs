import {closeSync, constants, fstatSync, openSync, readSync} from 'node:fs';
import {explainPinChange, matchesPin, type ToolPin} from './index.js';

function text(value: unknown): value is string {
 return typeof value === 'string' && value.trim().length > 0;
}

function approvedPin(value: unknown): value is ToolPin {
 if(value === null || typeof value !== 'object' || Array.isArray(value))return false;
 const pin = value as Record<string, unknown>;
 return Object.hasOwn(pin,'server') && text(pin.server) &&
  Object.hasOwn(pin,'name') && text(pin.name) &&
  Object.hasOwn(pin,'digest') && typeof pin.digest === 'string' &&
  pin.digest.length === 64 && /^[0-9a-f]+$/.test(pin.digest);
}

function verify(args: string[]): 'match' | 'changed' | 'invalid_input' {
 const [flag, server, pinPath, candidatePath] = args;
 if(args.length !== 4 || flag !== '--server' || !text(server) || !pinPath || !candidatePath)return 'invalid_input';
 try {
  const pin: unknown = readBoundedJson(pinPath);
  if(!approvedPin(pin))return 'invalid_input';
  const candidate = readBoundedJson(candidatePath) as Parameters<typeof matchesPin>[2];
  // The server argument comes from the trusted caller, never from the candidate or pin.
  return matchesPin(pin,server,candidate) ? 'match' : 'changed';
 } catch {
  return 'invalid_input';
 }
}

const MAX_JSON_BYTES = 1_048_576;
const MAX_JSON_DEPTH = 64;
const CATALOG_MAX_ENTRIES = 1000;
type Declaration = Extract<Parameters<typeof matchesPin>[2], Record<string, unknown>> & {name:string};
type Counts = {missing:number; unapproved:number; duplicatePins:number; duplicateTools:number; changed:number};

function assertJsonDepth(source:string):void {
 let depth = 0;
 let quoted = false;
 let escaped = false;
 for(const ch of source){
  if(quoted){
   if(escaped)escaped = false;
   else if(ch==='\\')escaped = true;
   else if(ch==='"')quoted = false;
  } else if(ch==='"')quoted = true;
  else if(ch==='{' || ch==='['){
   depth++;
   if(depth > MAX_JSON_DEPTH)throw new Error('Input too deeply nested');
  } else if(ch==='}' || ch===']'){
   depth--;
   if(depth < 0)throw new Error('Invalid JSON structure');
  }
 }
}

function readBoundedJson(path:string):unknown {
 const fd = openSync(path,constants.O_RDONLY | constants.O_NONBLOCK);
 try {
  const stat = fstatSync(fd);
  if(!stat.isFile() || stat.size > MAX_JSON_BYTES)throw new Error('Expected a bounded regular file');
  const data = Buffer.alloc(MAX_JSON_BYTES + 1);
  let bytes = 0;
  while(bytes < data.length){
   const read = readSync(fd,data,bytes,data.length-bytes,null);
   if(read === 0)break;
   bytes += read;
  }
  if(bytes > MAX_JSON_BYTES)throw new Error('Input too large');
  const source = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data.subarray(0,bytes));
  // Bound container nesting before the parser's reviver or the canonicalizer walks it.
  assertJsonDepth(source);
  return JSON.parse(source,(_key,value:unknown)=>{
   if(typeof value==='number' && !Number.isFinite(value))throw new Error('Invalid number');
   return value;
  });
 } finally {
  closeSync(fd);
 }
}

function namedTool(value:unknown):value is Declaration {
 if(value===null || typeof value!=='object' || Array.isArray(value))return false;
 const row = value as Record<string,unknown>;
 return Object.hasOwn(row,'name') && text(row.name);
}

function indexNames<T extends {name:string}>(items:T[]){
 const unique = new Map<string,T>();
 const repeated = new Set<string>();
 let extra = 0;
 for(const item of items){
  if(unique.has(item.name)){repeated.add(item.name);extra++;}
  else unique.set(item.name,item);
 }
 return {unique, repeated, extra};
}

function verifyCatalog(args:string[]):{status:'match'|'changed'; counts:Counts}|{status:'invalid_input'} {
 const [flag, server, pinsPath, catalogPath] = args;
 if(args.length!==4 || flag!=='--server' || !text(server) || !pinsPath || !catalogPath)return {status:'invalid_input'};
 try {
  const pins = readBoundedJson(pinsPath);
  const catalog = readBoundedJson(catalogPath);
  if(!Array.isArray(pins) || pins.length>CATALOG_MAX_ENTRIES || !pins.every(approvedPin) ||
   pins.some(pin=>pin.server!==server) || catalog===null || typeof catalog!=='object' || Array.isArray(catalog) ||
   !Object.hasOwn(catalog,'tools'))return {status:'invalid_input'};
  const tools = (catalog as Record<string,unknown>).tools;
  if(!Array.isArray(tools) || tools.length>CATALOG_MAX_ENTRIES || !tools.every(namedTool))return {status:'invalid_input'};
  const approved = indexNames(pins);
  const proposed = indexNames(tools);
  const counts:Counts = {missing:0, unapproved:0, duplicatePins:approved.extra, duplicateTools:proposed.extra, changed:0};
  for(const [name,pin] of approved.unique){
   const tool = proposed.unique.get(name);
   if(!tool)counts.missing++;
   else if(!approved.repeated.has(name) && !proposed.repeated.has(name) && !matchesPin(pin,server,tool))counts.changed++;
  }
  for(const name of proposed.unique.keys())if(!approved.unique.has(name))counts.unapproved++;
  return {status:Object.values(counts).some(count=>count>0) ? 'changed' : 'match',counts};
 } catch {
  return {status:'invalid_input'};
 }
}

type ExplainResult = Extract<ReturnType<typeof explainPinChange>, {status:'match'|'changed'}> |
 {status:'invalid_input'};

function explain(args:string[]):ExplainResult {
 const [flag, server, pinPath, baselinePath, candidatePath] = args;
 if(args.length!==5 || flag!=='--server' || !text(server) || !pinPath || !baselinePath || !candidatePath){
  return {status:'invalid_input'};
 }
 try {
  const pin = readBoundedJson(pinPath);
  if(!approvedPin(pin) || pin.server!==server)return {status:'invalid_input'};
  const baseline = readBoundedJson(baselinePath) as Parameters<typeof explainPinChange>[1];
  const candidate = readBoundedJson(candidatePath) as Parameters<typeof explainPinChange>[2];
  const result = explainPinChange(pin,baseline,candidate);
  if(result.status==='match' || result.status==='changed')return result;
  return {status:'invalid_input'};
 } catch {
  return {status:'invalid_input'};
 }
}

const args = process.argv.slice(2);
const result = args[0] === 'verify-catalog' ? verifyCatalog(args.slice(1)) :
 args[0] === 'explain' ? explain(args.slice(1)) : {status:verify(args)};
const report = JSON.stringify(result);
if(result.status === 'invalid_input')console.error(report);
else console.log(report);
process.exitCode = result.status === 'match' ? 0 : result.status === 'changed' ? 1 : 2;
