const version='2026-07-28';
const prefix='io.modelcontextprotocol/';
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const has=(v,k)=>Object.hasOwn(v,k);
const id=v=>typeof v==='string'||Number.isSafeInteger(v);
const text=v=>typeof v==='string'&&v.trim()!=='';
const pkey=key=>'io.modelcontextprotocol~1'+key;
const knownClient=['experimental','roots','sampling','elicitation','extensions'];
const knownServer=['experimental','logging','completions','prompts','resources','tools','extensions'];
export function checkDiscovery(fixture){
  const findings=[];
  const add=(code,path)=>findings.push({code,path});
  if(!obj(fixture)||(!has(fixture,'discovery')&&!has(fixture,'request')))return [{code:'FIXTURE_SHAPE',path:'/'}];
  function identity(meta,key,path){
    if(!has(meta,prefix+key))return;
    const value=meta[prefix+key];
    if(!obj(value)||typeof value.name!=='string'||typeof value.version!=='string')add('IDENTITY_SHAPE',path+'/'+pkey(key));
  }
  function capabilities(value,path,server){
    if(!obj(value)){add('CAPABILITIES_OBJECT',path);return;}
    for(const key of server?knownServer:knownClient){
      if(!has(value,key))continue;
      const row=value[key],where=path+'/'+key;
      if(!obj(row)){add('CAPABILITY_SHAPE',where);continue;}
      if((key==='extensions'||key==='experimental')&&Object.values(row).some(v=>!obj(v)))add('CAPABILITY_MAP_MEMBER',where);
      const flags=key==='resources'?['subscribe','listChanged']:key==='tools'||key==='prompts'?['listChanged']:[];
      for(const flag of flags)if(has(row,flag)&&typeof row[flag]!=='boolean')add('CAPABILITY_FLAG',where+'/'+flag);
      const nested=key==='sampling'?['context','tools']:key==='elicitation'?['form','url']:[];
      for(const field of nested)if(has(row,field)&&!obj(row[field]))add('CAPABILITY_SHAPE',where+'/'+field);
    }
  }
  function request(value,path,discovery){
    if(!obj(value)||value.jsonrpc!=='2.0'||!id(value.id)||has(value,'error')||has(value,'result'))add('REQUEST_ENVELOPE',path);
    const method=value?.method;
    if(!text(method)||(discovery?method!=='server/discover':method==='server/discover'||method==='initialize'||method.startsWith('notifications/')))add('REQUEST_METHOD',path+'/method');
    const params=value?.params,meta=obj(params)?params._meta:undefined,where=path+'/params/_meta';
    if(discovery&&obj(params)&&Object.keys(params).some(k=>k!=='_meta'))add('DISCOVERY_BODY_PARAMS',path+'/params');
    if(!obj(meta)){add('REQUEST_META',where);return;}
    if(meta[prefix+'protocolVersion']!==version)add('PROTOCOL_VERSION',where+'/'+pkey('protocolVersion'));
    capabilities(meta[prefix+'clientCapabilities'],where+'/'+pkey('clientCapabilities'),false);
    identity(meta,'clientInfo',where);
  }
  if(has(fixture,'discovery')){
    const pair=fixture.discovery,path='/discovery';
    if(!obj(pair))add('DISCOVERY_PAIR',path);
    else {
      request(pair.request,path+'/request',true);
      const response=pair.response,where=path+'/response';
      if(!obj(response)||response.jsonrpc!=='2.0'||!id(response.id)||has(response,'error')||has(response,'method'))add('RESPONSE_ENVELOPE',where);
      if(id(pair.request?.id)&&id(response?.id)&&pair.request.id!==response.id)add('RESPONSE_ID_MISMATCH',where+'/id');
      const result=response?.result,r=where+'/result';
      if(!obj(result))add('RESULT_OBJECT',r);
      else {
        if(result.resultType!=='complete')add('RESULT_TYPE',r+'/resultType');
        if(!Array.isArray(result.supportedVersions)||!result.supportedVersions.every(text)||!result.supportedVersions.includes(version))add('SUPPORTED_VERSIONS',r+'/supportedVersions');
        capabilities(result.capabilities,r+'/capabilities',true);
        if(!Number.isFinite(result.ttlMs)||result.ttlMs<0)add('CACHE_TTL',r+'/ttlMs');
        if(!['public','private'].includes(result.cacheScope))add('CACHE_SCOPE',r+'/cacheScope');
        if(has(result,'instructions')&&typeof result.instructions!=='string')add('INSTRUCTIONS_SHAPE',r+'/instructions');
        if(has(result,'_meta')){
          if(!obj(result._meta))add('RESULT_META',r+'/_meta');
          else identity(result._meta,'serverInfo',r+'/_meta');
        }
      }
    }
  }
  if(has(fixture,'request'))request(fixture.request,'/request',false);
  return findings;
}
