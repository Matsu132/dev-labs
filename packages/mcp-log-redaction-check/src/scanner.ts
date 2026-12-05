
export type Finding = { line: number; path: string; rule: string; severity: 'error' | 'warning' };
const rules: Array<{ id: string; severity: Finding['severity']; pattern: RegExp }> = [
 { id:'PRIVATE_KEY',severity:'error',pattern:/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i },
 { id:'BEARER_CREDENTIAL',severity:'error',pattern:/\bBearer\s+[A-Za-z0-9._~+\/-]{12,}/i },
 { id:'SECRET_ASSIGNMENT',severity:'error',pattern:/\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password)\b\s*[:=]\s*["']?[^\s"']{8,}/i },
 { id:'AWS_ACCESS_KEY',severity:'error',pattern:/\bAKIA[0-9A-Z]{16}\b/ },
 { id:'EMAIL_ADDRESS',severity:'warning',pattern:/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i }
];
function walk(value:unknown,path:string,line:number,out:Finding[]):void {
 if(typeof value==='string'){for(const rule of rules)if(rule.pattern.test(value))out.push({line,path,rule:rule.id,severity:rule.severity});}
 else if(Array.isArray(value))value.forEach((v,i)=>walk(v,`${path}[${i}]`,line,out));
 else if(value!==null&&typeof value==='object')for(const [k,v] of Object.entries(value))walk(v,path?`${path}.${k}`:k,line,out);
}
export function scanLogJsonl(input:string):Finding[]{
 const out:Finding[]=[];
 input.split(/\r?\n/).forEach((raw,i)=>{
  if(!raw.trim())return;
  let value:unknown;try{value=JSON.parse(raw) as unknown;}catch{out.push({line:i+1,path:'$',rule:'INVALID_JSON',severity:'error'});return;}
  if(value===null||typeof value!=='object'||Array.isArray(value)){out.push({line:i+1,path:'$',rule:'INVALID_MESSAGE',severity:'error'});return;}
  const msg=value as Record<string,unknown>;if(msg.method!=='notifications/message')return;
  const params=msg.params;
  if(params===null||typeof params!=='object'||Array.isArray(params)){out.push({line:i+1,path:'$.params',rule:'INVALID_LOG_PARAMS',severity:'error'});return;}
  walk((params as Record<string,unknown>).data,'$.params.data',i+1,out);
 });return out;
}
