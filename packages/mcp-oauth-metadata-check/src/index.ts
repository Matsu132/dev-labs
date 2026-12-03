type DocumentKind = 'authorization-server' | 'protected-resource';
type Field = 'issuer' | 'resource' | 'authorization_servers' | 'authorization_endpoint' |
  'token_endpoint' | 'jwks_uri' | 'registration_endpoint' | 'revocation_endpoint' |
  'introspection_endpoint' | 'pushed_authorization_request_endpoint' | 'device_authorization_endpoint';
type Finding = {severity:'error'|'warning'; code:string; field?:Field};
type Options = {kind:DocumentKind; expected:string; requireJwks?:boolean};

const authorizationUrls = [
  'authorization_endpoint','token_endpoint','jwks_uri','registration_endpoint',
  'revocation_endpoint','introspection_endpoint','pushed_authorization_request_endpoint',
  'device_authorization_endpoint',
] as const;
const record=(value:unknown):value is Record<string,unknown>=>
  typeof value==='object' && value!==null && !Array.isArray(value);

function urlCode(value:unknown, issuer=false):'INVALID_URL'|'NON_HTTPS_URL'|undefined {
  if(typeof value!=='string'||!/^[a-z][a-z\d+.-]*:\/\//i.test(value)||
     /[\s\\\u0000-\u001f\u007f]/.test(value)||value.includes('#')||(issuer&&value.includes('?')))return 'INVALID_URL';
  try{
    const url=new URL(value);
    if(!url.hostname||url.username||url.password)return 'INVALID_URL';
    if(url.protocol!=='https:')return 'NON_HTTPS_URL';
  }catch{return 'INVALID_URL';}
}

export function checkMetadata(input:unknown,options:Options):Finding[] {
  const {kind,expected,requireJwks=false}=options;
  if((kind!=='authorization-server'&&kind!=='protected-resource')||
     (requireJwks&&kind!=='authorization-server')||urlCode(expected,kind==='authorization-server')){
    return [{severity:'error',code:'INVALID_EXPECTATION'}];
  }
  if(!record(input))return [{severity:'error',code:'INVALID_DOCUMENT'}];
  const findings:Finding[]=[];
  const identity=kind==='authorization-server'?'issuer':'resource';
  const add=(code:string,field:Field,severity:Finding['severity']='error')=>
    findings.push({severity,code,field});
  const checkUrl=(field:Field, value:unknown, issuer=false)=>{
    const code=urlCode(value,issuer);
    if(code)add(code,field);
    return code===undefined;
  };
  if(!Object.hasOwn(input,identity))add('MISSING_IDENTITY',identity);
  else if(checkUrl(identity,input[identity],identity==='issuer')&&input[identity]!==expected){
    add(identity==='issuer'?'ISSUER_MISMATCH':'RESOURCE_MISMATCH',identity);
  }

  if(kind==='authorization-server'){
    for(const field of authorizationUrls){
      if(Object.hasOwn(input,field))checkUrl(field,input[field]);
    }
    if(requireJwks&&!Object.hasOwn(input,'jwks_uri'))add('MISSING_JWKS_URI','jwks_uri');
    if(Object.hasOwn(input,'registration_endpoint'))add('DEPRECATED_DCR','registration_endpoint','warning');
  }else{
    if(Object.hasOwn(input,'jwks_uri'))checkUrl('jwks_uri',input.jwks_uri);
    if(Object.hasOwn(input,'authorization_servers')){
      const issuers=input.authorization_servers;
      if(!Array.isArray(issuers)||issuers.length===0)add('INVALID_ISSUER_LIST','authorization_servers');
      else{
        const codes=new Set((issuers as unknown[]).map(issuer=>urlCode(issuer,true)));
        for(const code of ['INVALID_URL','NON_HTTPS_URL'] as const){
          if(codes.has(code))add(code,'authorization_servers');
        }
      }
    }
  }
  return findings;
}
