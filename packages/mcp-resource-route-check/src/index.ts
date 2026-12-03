type Finding = {code:string; routes?:number[]; sample?:number; expectedRoute?:number; actualRoute?:number};
const record=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const variable=/^\{[A-Za-z_][A-Za-z0-9_]*\}$/;
const literal=/^[A-Za-z0-9._~-]+$/;
function segments(s:string,template:boolean):string[] {
  if(s.length>2048) throw new Error('length');
  const m=/^([a-z][a-z0-9+.-]*:\/\/[a-z0-9.-]+)(\/.*)?$/.exec(s);
  if(!m) throw new Error('unsupported URI');
  const parts=m[2]?.slice(1).split('/')??[];
  if(parts.some(x=>!literal.test(x)&&!(template&&variable.test(x))||x==='.'||x==='..')) throw new Error('unsupported segment');
  const vars=parts.filter(x=>variable.test(x));
  if(new Set(vars).size!==vars.length) throw new Error('repeated variable');
  return [m[1],...parts];
}
export function checkRoutes(input:unknown):Finding[]{
  if(!record(input)||!Array.isArray(input.templates)||!Array.isArray(input.samples)||input.templates.length>200||input.samples.length>1000||
    (input.requireCoverage!==undefined&&typeof input.requireCoverage!=='boolean')) return [{code:'INVALID_FIXTURE'}];
  try {
    const routes=input.templates.map((v:unknown)=>{if(typeof v!=='string')throw new Error();return segments(v,true);});
    const samples=input.samples.map((v:unknown)=>{
      if(typeof v==='string')return {parts:segments(v,false),expectedRoute:undefined};
      if(!record(v)||typeof v.uri!=='string'||typeof v.expectedRoute!=='number'||
        !Number.isInteger(v.expectedRoute)||v.expectedRoute<0||v.expectedRoute>=routes.length)throw new Error();
      return {parts:segments(v.uri,false),expectedRoute:v.expectedRoute};
    });
    const out:Finding[]=[];
    const covered=new Set<number>();
    for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++){
      const a=routes[i],b=routes[j];
      if(a.length===b.length&&a.every((v,k)=>v===b[k]||variable.test(v)||variable.test(b[k])))out.push({code:'OVERLAPPING_TEMPLATES',routes:[i,j]});
    }
    samples.forEach(({parts:s,expectedRoute},i)=>{
      const matches=routes.flatMap((r,j)=>r.length===s.length&&r.every((v,k)=>v===s[k]||variable.test(v))?[j]:[]);
      if(matches.length!==1)out.push({code:matches.length?'AMBIGUOUS_SAMPLE':'UNMATCHED_SAMPLE',sample:i,routes:matches});
      else if(expectedRoute!==undefined&&matches[0]!==expectedRoute)out.push({
        code:'UNEXPECTED_SAMPLE_ROUTE',sample:i,expectedRoute,actualRoute:matches[0],
      });
      else if(input.requireCoverage===true)covered.add(matches[0]);
    });
    if(input.requireCoverage===true)routes.forEach((_,index)=>{
      if(!covered.has(index))out.push({code:'UNCOVERED_TEMPLATE',routes:[index]});
    });
    return out;
  }catch{return [{code:'INVALID_FIXTURE'}];}
}
