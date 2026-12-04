const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const has=(v,k)=>Object.hasOwn(v,k);
const methods=new Set(['tools/list','prompts/list','resources/list','resources/templates/list']);
const top=new Set(['protocolVersion','method','sameCollection','pages']);
const hints=new Set(['cacheScope','ttlMs']);

export function checkPages(value){
  const findings=[];
  const add=(code,path,severity='error')=>findings.push({code,path,severity});
  if(!object(value)||Object.keys(value).some(k=>!top.has(k))){
    add('FIXTURE_SHAPE','/');return findings;
  }
  if(value.protocolVersion!=='2026-07-28')add('PROTOCOL_VERSION','/protocolVersion');
  if(!methods.has(value.method))add('COLLECTION_METHOD','/method');
  if(value.sameCollection!==true)add('COLLECTION_ATTESTATION','/sameCollection');
  if(!Array.isArray(value.pages)||value.pages.length<1||value.pages.length>100)add('PAGES_SHAPE','/pages');
  if(findings.length)return findings;
  let scope,ttl;
  for(const [i,page] of value.pages.entries()){
    const path='/pages/'+i;
    if(!object(page)||Object.keys(page).some(k=>!hints.has(k))){
      add('PAGE_SHAPE',path);continue;
    }
    if(!has(page,'cacheScope'))add('CACHE_SCOPE_MISSING',path+'/cacheScope');
    else if(page.cacheScope!=='public'&&page.cacheScope!=='private')add('CACHE_SCOPE_INVALID',path+'/cacheScope');
    else if(scope===undefined)scope=page.cacheScope;
    else if(scope!==page.cacheScope)add('CACHE_SCOPE_CHANGED',path+'/cacheScope');

    if(!has(page,'ttlMs'))add('CACHE_TTL_MISSING',path+'/ttlMs');
    else if(!Number.isFinite(page.ttlMs)||page.ttlMs<0)add('CACHE_TTL_INVALID',path+'/ttlMs');
    else if(ttl===undefined)ttl=page.ttlMs;
    else if(ttl!==page.ttlMs)add('CACHE_TTL_CHANGED',path+'/ttlMs','warning');
  }
  return findings;
}
