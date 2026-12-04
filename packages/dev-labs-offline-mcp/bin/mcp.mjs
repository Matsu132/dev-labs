import { Transform } from 'node:stream';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { lintCatalog, outputSchemaProfiles } from '../dist/mcp-catalog-lint/src/lint.js';
import { checkResult } from '../dist/mcp-result-contract-check/src/index.js';
import { checkRoutes } from '../dist/mcp-resource-route-check/src/index.js';
import { checkBehavior } from '../dist/mcp-annotation-behavior-check/src/index.js';
import { checkSubscription } from '../dist/mcp-subscription-contract-check/src/index.js';
import { collectCatalog, PaginationError } from '../dist/mcp-pagination-guard/src/index.js';
import { evaluate } from '../dist/mcp-origin-policy-check/src/index.js';
import { explainPinChange } from '../dist/mcp-tool-pin/src/index.js';

const MAX_LINE=64*1024;
const object = v => !!v && typeof v==='object' && !Array.isArray(v);
const fail=()=>{throw Error();};
const shape=v=>object(v)?v:fail();
const text=v=>typeof v==='string'?v:fail();
const inspect=value=>{
  let nodes=0;
  function visit(v,d){
    if(++nodes>4096||d>24||(typeof v==='number'&&!Number.isFinite(v))) fail();
    if(v!==null && typeof v==='object') for(const child of Object.values(v)) visit(child,d+1);
  }
  visit(value,0);
};
// Enforce wire bounds before passing complete frames to SDK, including ones it would reject.
let frame=Buffer.alloc(0);
const input=new Transform({transform(chunk,_encoding,callback){
  try {
    let start=0;
    for(let i=0;i<chunk.length;i++){
      if(chunk[i]!==10) continue;
      const tail=chunk.subarray(start,i);
      if(frame.length+tail.length>MAX_LINE) fail();
      const complete=Buffer.concat([frame,tail]);
      inspect(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(complete)));
      this.push(Buffer.concat([complete,Buffer.from('\n')]));
      frame=Buffer.alloc(0);
      start=i+1;
    }
    const rest=chunk.subarray(start);
    if(frame.length+rest.length>MAX_LINE) fail();
    frame=Buffer.concat([frame,rest]);
    callback();
  } catch { callback(Error('Invalid or oversized MCP frame')); }
}});
input.on('error',()=>{process.exitCode=2;process.stdin.unpipe(input);process.stdin.pause();});

const findingCodes = list => ({findings:list.map(({code,severity})=>severity?{code,severity}:{code})});
const supportedSchema=new Set(['$schema','type','properties','required','additionalProperties','items',
  'minLength','maxLength','minItems','maxItems','minimum','maximum','enum','const','description','title']);
function boundedSchema(schema,d=0){
  if(typeof schema==='boolean') return;
  shape(schema);
  if(d>6) fail();
  for(const [k,v] of Object.entries(schema)){
    if(!supportedSchema.has(k)) fail();
    if(k==='properties'){
      shape(v);
      if(Object.keys(v).length>32) fail();
      for(const child of Object.values(v)) boundedSchema(child,d+1);
    } else if(k==='items'||k==='additionalProperties') boundedSchema(v,d+1);
  }
}
const server=new McpServer({name:'dev-labs-offline-mcp',version:'0.1.0'});
function register(name,description,handler){
  server.registerTool(name,{description,inputSchema:z.object({fixture:z.json()}),annotations:{
    readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false,
  }},async ({fixture})=>{
    try{
      const result=await handler(fixture);
      const serialized=JSON.stringify(result);
      if(Buffer.byteLength(serialized)>MAX_LINE) fail();
      return {structuredContent:result,content:[{type:'text',text:serialized}]};
    } catch{
      return {isError:true,content:[{type:'text',text:'Invalid or unsupported bounded fixture.'}]};
    }
  });
}
register('lint_catalog','Lint one saved MCP catalog; accepts catalog and optional outputSchemaProfile.',f=>{
  const {catalog,outputSchemaProfile}=shape(f);
  if(outputSchemaProfile!==undefined&&!outputSchemaProfiles.includes(outputSchemaProfile)) fail();
  return findingCodes(lintCatalog(catalog,outputSchemaProfile));
});
register('check_result','Check a saved MCP result, optionally against a bounded basic schema.',f=>{
  const {schema,result,expectedOutcome}=shape(f);
  if(schema!==undefined) boundedSchema(schema);
  if(expectedOutcome!==undefined&&!['success','tool-error'].includes(expectedOutcome)) fail();
  return findingCodes(checkResult(schema,result,expectedOutcome));
});
register('check_resource_routes','Check one saved resource route fixture.',f=>findingCodes(checkRoutes(f)));
register('check_annotation_behavior','Check declared annotations against saved before/after states.',f=>findingCodes(checkBehavior(f)));
register('check_subscription','Check saved requested and granted subscription options.',f=>findingCodes(checkSubscription(f)));
register('check_pagination','Use the pagination guard on an ordered array of saved pages; never fetches.',async f=>{
  const {pages}=shape(f);
  if(!Array.isArray(pages)||pages.length>100) fail();
  let i=0;
  try{
    const items=await collectCatalog(async ()=>pages[i++],item=>shape(item).id);
    return {findings:[],count:items.length};
  } catch(error){
    if(error instanceof PaginationError) return {findings:[{code:error.code}]};
    throw error;
  }
});
register('check_origin_policy','Evaluate saved synthetic Host and Origin fields against a local policy.',f=>{
  const {policy,headers}=shape(f);
  shape(policy);
  shape(headers);
  for(const key of ['hosts','origins']){
    if(!Array.isArray(policy[key])||!policy[key].every(v=>typeof v==='string')) fail();
  }
  for(const key of ['host','origin']) if(headers[key]!==undefined) text(headers[key]);
  return evaluate(policy,headers);
});
register('check_tool_pin','Compare one saved candidate declaration with its approved baseline and pin.',f=>{
  const {pin,previous,candidate}=shape(f);
  shape(pin);
  for(const key of ['server','name','digest']) text(pin[key]);
  return explainPinChange(pin,previous,candidate);
});
await server.connect(new StdioServerTransport(input,process.stdout));
process.stdin.pipe(input);
