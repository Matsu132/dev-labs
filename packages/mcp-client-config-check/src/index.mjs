import {posix,win32} from 'node:path';

const maxServers=128;
const maxNodes=4096;
const maxDepth=32;
const object=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const nonempty=value=>typeof value==='string'&&value.length>0&&value.trim()===value;
const invalid=()=>({exit:2,findings:[{code:'INVALID_CONFIG'}]});
const localHttp=/^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?(?:[/?#]|$)/i;
const validEnvKey=/^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const secretKey=/(?:TOKEN|SECRET|PASSWORD|API_?KEY)$/i;

// Native JSON parsing validates syntax first. Walk the syntactically valid
// spelling afterward to retain server key order and duplicate keys that
// JSON.parse alone would silently collapse.
function scanServerKeys(text){
  let index=0,nodes=0;
  const names=[];
  const space=()=>{while(/[ \n\r\t]/.test(text[index]??''))index++;};
  function string(decode){
    const start=index++;
    while(index<text.length){
      const ch=text[index++];
      if(ch==='"')break;
      if(ch==='\\')index++;
    }
    return decode?JSON.parse(text.slice(start,index)):undefined;
  }
  function walk(depth,isServers=false){
    if(++nodes>maxNodes||depth>maxDepth)throw new Error();
    space();
    if(text[index]==='{'){
      index++;
      space();
      const seen=new Set();
      while(text[index]!=='}'){
        const key=string(true);
        if(isServers){
          if(names.length>=maxServers)throw new Error();
          names.push(key);
        }else if(seen.has(key))throw new Error();
        seen.add(key);
        space();
        index++;
        walk(depth+1,depth===0&&key==='mcpServers');
        space();
        if(text[index]!==',')break;
        index++;
        space();
      }
      index++;
    }else if(text[index]==='['){
      index++;
      space();
      while(text[index]!==']'){
        walk(depth+1);
        space();
        if(text[index]!==',')break;
        index++;
      }
      index++;
    }else if(text[index]==='"'){
      string(false);
    }else{
      while(index<text.length&&!/[}\], \n\r\t]/.test(text[index]))index++;
    }
  }
  walk(0);
  return names;
}

function urlFinding(value){
  if(!nonempty(value)||!/^\w[\w+.-]*:\/\//.test(value)||/[\s\\]/.test(value))return 'INVALID_URL';
  let url;
  try{url=new URL(value);}catch{return 'INVALID_URL';}
  if(!url.hostname||url.username||url.password)return 'INVALID_URL';
  if(url.protocol!=='https:'&&!(url.protocol==='http:'&&localHttp.test(value)))return 'REMOTE_URL_REQUIRES_HTTPS';
}

function isRelativeCommand(value){
  return (value.includes('/')||value.includes('\\')||/^[A-Za-z]:/.test(value))&&
    !posix.isAbsolute(value)&&!win32.isAbsolute(value);
}

/** Static offline lint only; no environment, filesystem or client access. */
export function checkClientConfig(source){
  let config,names;
  try{
    if(typeof source!=='string')return invalid();
    config=JSON.parse(source);
    if(!object(config)||!object(config.mcpServers))return invalid();
    names=scanServerKeys(source);
  }catch{return invalid();}
  const findings=[],first=new Map(),duplicates=new Set();
  for(const [server,name] of names.entries()){
    const previousServer=first.get(name);
    if(previousServer===undefined)first.set(name,server);
    else{
      duplicates.add(name);
      findings.push({code:'DUPLICATE_SERVER_NAME',server,previousServer});
    }
  }
  for(const [name,server] of first){
    if(duplicates.has(name))continue;
    const value=config.mcpServers[name];
    const add=(code,extra={})=>findings.push({code,server,...extra});
    if(!object(value)||!nonempty(name)||name.length>128){
      add('INVALID_SERVER');
      continue;
    }
    const command=Object.hasOwn(value,'command'),url=Object.hasOwn(value,'url');
    if(!command&&!url)add('SERVER_ENDPOINT_REQUIRED');
    if(command&&url)add('CONFLICTING_SERVER_ENDPOINTS');
    if(Object.hasOwn(value,'type')&&!(
      (value.type==='stdio'&&command&&!url)||
      (['http','streamable-http','sse'].includes(value.type)&&url&&!command)
    ))add('INVALID_TRANSPORT');
    if(command){
      if(!nonempty(value.command)||value.command.length>2048)add('INVALID_COMMAND');
      else if(isRelativeCommand(value.command))add('RELATIVE_STDIO_COMMAND');
    }
    if(url){
      const code=urlFinding(value.url);
      if(code)add(code);
    }
    if(Object.hasOwn(value,'args')&&(!Array.isArray(value.args)||value.args.length>128||
      value.args.some(arg=>typeof arg!=='string'||arg.length>2048)))add('INVALID_ARGUMENTS');
    if(Object.hasOwn(value,'env')){
      if(!object(value.env)||Object.keys(value.env).length>128)add('INVALID_ENV');
      else{
        for(const [key,setting] of Object.entries(value.env)){
          if(!validEnvKey.test(key)||typeof setting!=='string'||setting.length>2048){
            add('INVALID_ENV');
            break;
          }
          if(secretKey.test(key)&&/^[A-Za-z0-9_.~-]{16,2048}$/.test(setting))add('POSSIBLE_LITERAL_SECRET',{key});
        }
      }
    }
  }
  return {exit:findings.length?1:0,findings};
}
