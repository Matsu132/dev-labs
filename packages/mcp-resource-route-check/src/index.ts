type Finding = {code:string; routes?:number[]; sample?:number; expectedRoute?:number; actualRoute?:number; staticResource?:number; expectedStaticResource?:number};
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
const matchingRoutes=(routes:string[][],parts:string[])=>routes.flatMap((route,index)=>
  route.length===parts.length&&route.every((value,segment)=>value===parts[segment]||variable.test(value))?[index]:[]);
function parseRoutes(input:unknown){
  if(!record(input)||!Array.isArray(input.templates)||input.templates.length>200||
    (input.staticResources!==undefined&&(!Array.isArray(input.staticResources)||input.staticResources.length>200)))throw new Error();
  const templates=(input.templates as unknown[]).map(template=>{
    if(typeof template!=='string')throw new Error();
    return template;
  });
  const routes=templates.map(template=>segments(template,true));
  const fixed=new Map<string,{index:number;parts:string[]}>();
  const staticResources=(input.staticResources as unknown[]|undefined)??[];
  staticResources.forEach((uri,index)=>{
    if(typeof uri!=='string')throw new Error();
    const parts=segments(uri,false);
    if(fixed.has(uri))throw new Error();
    fixed.set(uri,{index,parts});
  });
  return {templates,routes,fixed};
}
const validIndex=(value:unknown,count:number):value is number=>
  typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<count;
type RouteSet=ReturnType<typeof parseRoutes>;
type SampleOutcome={routes:number[];staticResource?:number};
function resolveSample({routes,fixed}:RouteSet,uri:string,parts:string[]):SampleOutcome{
  const staticResource=fixed.get(uri)?.index;
  return staticResource===undefined?{routes:matchingRoutes(routes,parts)}:{routes:[],staticResource};
}
function bindingFinding(bindings:unknown,route:string[],parts:string[]):string|undefined{
  if(!record(bindings)||Object.keys(bindings).length>128)return 'INVALID_TEMPLATE_BINDINGS';
  const names=new Set(route.filter(value=>variable.test(value)).map(value=>value.slice(1,-1)));
  if(Object.values(bindings).some(value=>typeof value!=='string'||value.length>2048||
    !literal.test(value)||value==='.'||value==='..'))return 'INVALID_TEMPLATE_BINDINGS';
  if(Object.keys(bindings).some(name=>!names.has(name)))return 'UNKNOWN_TEMPLATE_BINDINGS';
  if([...names].some(name=>!Object.hasOwn(bindings,name)))return 'MISSING_TEMPLATE_BINDINGS';
  if(route.length!==parts.length||route.some((value,index)=>
    (variable.test(value)?bindings[value.slice(1,-1)]:value)!==parts[index]))return 'TEMPLATE_BINDING_URI_MISMATCH';
}
export function checkRoutes(input:unknown):Finding[]{
  if(!record(input)||!Array.isArray(input.samples)||input.samples.length>1000||
    (input.requireCoverage!==undefined&&typeof input.requireCoverage!=='boolean')) return [{code:'INVALID_FIXTURE'}];
  try {
    const definition=parseRoutes(input);
    const {routes,fixed}=definition;
    const samples=input.samples.map((v:unknown)=>{
      if(typeof v==='string')return {uri:v,parts:segments(v,false),expectedRoute:undefined,expectedStaticResource:undefined,bindingCode:undefined};
      if(!record(v)||typeof v.uri!=='string')throw new Error();
      const {uri,expectedRoute,expectedStaticResource}=v;
      const parts=segments(uri,false);
      if(expectedStaticResource!==undefined){
        if(expectedRoute!==undefined||Object.hasOwn(v,'bindings')||!validIndex(expectedStaticResource,fixed.size))throw new Error();
        return {uri,parts,expectedRoute:undefined,expectedStaticResource,bindingCode:undefined};
      }
      if(!validIndex(expectedRoute,routes.length))throw new Error();
      return {uri,parts,expectedRoute,expectedStaticResource:undefined,
        bindingCode:Object.hasOwn(v,'bindings')?bindingFinding(v.bindings,routes[expectedRoute],parts):undefined};
    });
    const out:Finding[]=[];
    const covered=new Set<number>();
    for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++){
      const a=routes[i],b=routes[j];
      if(a.length===b.length&&a.every((v,k)=>v===b[k]||variable.test(v)||variable.test(b[k])))out.push({code:'OVERLAPPING_TEMPLATES',routes:[i,j]});
    }
    for(const {index:staticResource,parts} of fixed.values()){
      const matches=matchingRoutes(routes,parts);
      if(matches.length)out.push({code:'STATIC_RESOURCE_PRECEDES_TEMPLATE',staticResource,routes:matches});
    }
    samples.forEach(({uri,parts:s,expectedRoute,expectedStaticResource,bindingCode},i)=>{
      if(bindingCode!==undefined){
        out.push({code:bindingCode,sample:i,expectedRoute});
        return;
      }
      const {routes:matches,staticResource}=resolveSample(definition,uri,s);
      if(expectedStaticResource!==undefined){
        if(staticResource!==undefined){
          if(staticResource!==expectedStaticResource)out.push({
            code:'UNEXPECTED_STATIC_RESOURCE',sample:i,expectedStaticResource,staticResource,
          });
        }else out.push({
          code:matches.length?'EXPECTED_STATIC_RESOURCE_MATCHED_TEMPLATE':'EXPECTED_STATIC_RESOURCE_UNMATCHED',
          sample:i,expectedStaticResource,routes:matches,
        });
        return;
      }
      if(staticResource!==undefined){
        if(expectedRoute!==undefined)out.push({code:'SAMPLE_MATCHES_STATIC_RESOURCE',sample:i,expectedRoute,staticResource});
        return;
      }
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

type ComparisonFinding={code:string;sample?:number;before?:SampleOutcome;after?:SampleOutcome};
function signature(definition:RouteSet,outcome:SampleOutcome):string{
  // The same sample is supplied to both sides, so any static match is the same literal URI.
  if(outcome.staticResource!==undefined)return 'static';
  return JSON.stringify(outcome.routes.map(index=>definition.templates[index]).sort());
}
export function compareRoutes(input:unknown):ComparisonFinding[]{
  if(!record(input)||!Array.isArray(input.samples)||input.samples.length>1000)return [{code:'INVALID_FIXTURE'}];
  try{
    const before=parseRoutes(input.before),after=parseRoutes(input.after);
    const findings:ComparisonFinding[]=[];
    input.samples.forEach((uri:unknown,sample:number)=>{
      if(typeof uri!=='string')throw new Error();
      const parts=segments(uri,false);
      const previous=resolveSample(before,uri,parts),current=resolveSample(after,uri,parts);
      if(signature(before,previous)===signature(after,current))return;
      const code=current.staticResource!==undefined?'SAMPLE_ROUTE_CHANGED':
        current.routes.length===0?'SAMPLE_MATCH_MISSING':
        current.routes.length>1?'SAMPLE_MATCH_AMBIGUOUS':'SAMPLE_ROUTE_CHANGED';
      findings.push({code,sample,before:previous,after:current});
    });
    return findings;
  }catch{return [{code:'INVALID_FIXTURE'}];}
}
