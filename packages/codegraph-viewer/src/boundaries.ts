import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import type {CodeGraph} from './index.js';

type BoundaryRule={from:string;to:string};
const maxRuleBytes=64*1024;
const maxRules=64;
const maxFindings=50;

function folder(value:unknown):value is string{
  if(typeof value!=='string'||value.length>512)return false;
  if([...value].some(char=>char.charCodeAt(0)<32||'\\:*?[]{}'.includes(char)))return false;
  if(/[+@!]\(/.test(value))return false;
  return !value.split('/').some(part=>!part||part==='.'||part==='..');
}

export async function loadBoundaryRules(filename:string):Promise<BoundaryRule[]>{
  const handle=await open(filename,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    if(!(await handle.stat()).isFile())throw Error('Not a regular file');
    const buffer=Buffer.alloc(maxRuleBytes+1);
    let length=0;
    while(length<buffer.length){
      const {bytesRead}=await handle.read(buffer,length,buffer.length-length,null);
      if(!bytesRead)break;
      length+=bytesRead;
    }
    if(length>maxRuleBytes)throw Error('Rule file exceeds 64 KiB');
    const input:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,length)));
    if(!Array.isArray(input)||!input.length||input.length>maxRules)throw Error('Expected 1–64 rules');
    return (input as unknown[]).map(rule=>{
      if(rule===null||typeof rule!=='object'||!('from' in rule)||!('to' in rule)||
        Object.keys(rule).length!==2||!folder(rule.from)||!folder(rule.to))throw Error('Expected literal from and to directories');
      return {from:rule.from,to:rule.to};
    });
  }finally{await handle.close();}
}

const ordered=(a:string,b:string)=>a<b?-1:a>b?1:0;
export function checkBoundaries(graph:CodeGraph,rules:readonly BoundaryRule[]){
  const seen=new Map<string,{from:string;to:string}>();
  for(const {from,to,typeOnly} of graph.edges){
    if(!typeOnly)seen.set(JSON.stringify([from,to]),{from,to});
  }
  const pairs=[...seen.values()].sort((a,b)=>ordered(a.from,b.from)||ordered(a.to,b.to));
  const findings:{rule:number;from:string;to:string}[]=[];
  let total=0;
  rules.forEach(({from,to},rule)=>{
    const fromPrefix=from+'/',toPrefix=to+'/';
    for(const pair of pairs){
      if(!pair.from.startsWith(fromPrefix)||!pair.to.startsWith(toPrefix))continue;
      total++;
      if(findings.length<maxFindings)findings.push({rule,...pair});
    }
  });
  return {total,truncated:total>findings.length,findings};
}
