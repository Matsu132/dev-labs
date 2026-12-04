const section='io.github.matsu132/container-runtime';
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(x,k)=>Object.hasOwn(x,k)?x[k]:undefined;
const nameRe=/^[A-Za-z_][A-Za-z0-9_]{0,127}$/u;
const credential=/(?:^|_)(?:TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|ACCESS_KEY|PRIVATE_KEY|CREDENTIALS?)(?:_|$)/i;
const placeholder=/^\$(?:[A-Za-z_][A-Za-z0-9_]*|\{[A-Za-z_][A-Za-z0-9_]*\})$/u;
const printable=v=>typeof v==='string'&&v.length<=4096&&!/[\u0000-\u001f\u007f]/u.test(v);
const fail=()=>{throw Error('Unsupported saved fixture');};
const report=(file,code,line=null,name)=>({file,line,code,...(name!==undefined&&{name})});
const argv=value=>Array.isArray(value)&&value.length<=128&&value.every(printable);
const optCommand=value=>value===undefined||value===null?undefined:argv(value)?value:value===''?[]:typeof value==='string'?null:fail();
const none={entry:undefined,cmd:undefined,user:undefined,userLine:null,expose:[]};

function inspectDocker(text,findings){
  const lines=text.split(/\r\n?|\n/u);
  if(lines.length>5000)fail();
  let stage,ownCmd=false;
  const stages=new Map();
  for(const [i,raw] of lines.entries()){
    const line=i+1,source=raw.trim();
    if(!source||source[0]==='#')continue;
    const m=/^([A-Za-z]+)[ \t]+(.+)$/u.exec(source);
    if(!m)fail();
    const key=m[1].toUpperCase(),body=m[2].trim();
    if(key==='FROM'){
      if(body.endsWith('\\'))fail();
      const spec=/^(?:--platform=[^ ]+ +)?([^ \t]+)(?:[ \t]+AS[ \t]+([A-Za-z0-9_.-]+))?$/iu.exec(body);
      if(!spec)fail();
      const image=spec[1],base=stages.get(image.toLowerCase());
      const short=image.slice(image.lastIndexOf('/')+1);
      if(!base&&image!=='scratch'&&!image.includes('@')&&!image.includes('$')&&
         (!short.includes(':')||short.endsWith(':latest')))findings.push(report('Dockerfile','MUTABLE_BASE_LATEST',line));
      stage=base?{...base,expose:[...base.expose]}:image==='scratch'?{...none,entry:[],cmd:[],expose:[]}:{...none,expose:[]};
      ownCmd=false;
      if(spec[2]){
        const alias=spec[2].toLowerCase();
        if(stages.has(alias))fail();
        stages.set(alias,stage);
      }
      continue;
    }
    const tracked=['ENTRYPOINT','CMD','USER','EXPOSE','ENV'].includes(key);
    if(body.endsWith('\\')){
      if(tracked)fail();
      fail();
    }
    if(body.includes('<<')&&!tracked)fail();
    if(!tracked)continue;
    if(!stage)fail();
    if(key==='USER'){
      if(!/^[^ \t]+$/u.test(body))fail();
      stage.user=body;stage.userLine=line;
    }else if(key==='ENTRYPOINT'||key==='CMD'){
      let value=null;
      if(body.startsWith('[')){
        value=JSON.parse(body);
        if(!argv(value))fail();
      }
      if(key==='CMD'){stage.cmd=value;ownCmd=true;}
      else{stage.entry=value;if(!ownCmd)stage.cmd=[];}
    }else if(key==='EXPOSE'){
      const tokens=body.split(/[ \t]+/u);
      if(tokens.some(x=>!/^([1-9][0-9]{0,4})(?:\/(?:tcp|udp))?$/iu.test(x)||Number(x.split('/')[0])>65535))fail();
      stage.expose.push(line);
    }else{
      const legacy=/^([A-Za-z_]\w{0,127})[ \t]+(.+)$/u.exec(body);
      const entries=[];
      if(legacy)entries.push([legacy[1],legacy[2]]);
      else {
        const matcher=/([A-Za-z_]\w{0,127})=("(?:[^"\\]|\\.)*"|'[^']*'|[^ \t"']*)/uy;
        let j=0;
        while(j<body.length){
          matcher.lastIndex=j;
          const item=matcher.exec(body);
          if(!item||(body[matcher.lastIndex]&&!/[ \t]/u.test(body[matcher.lastIndex])))fail();
          entries.push([item[1],item[2]]);
          j=matcher.lastIndex;
          while(/[ \t]/u.test(body[j]??''))j++;
        }
      }
      for(const [name,rawValue] of entries){
        const quoted=rawValue[0];
        const unquoted=quoted==='"'||quoted==="'"?rawValue.slice(1,-1):rawValue;
        if(credential.test(name)&&unquoted&&(quoted==="'"||!placeholder.test(unquoted))){
          findings.push(report('Dockerfile','LITERAL_CREDENTIAL_ENV',line,name));
        }
      }
    }
  }
  if(!stage)fail();
  return stage;
}

const validPort=value=>Number.isInteger(value)&&value>=1&&value<=65535;
function validShortPort(value,allowPublished){
  if(typeof value!=='string')return false;
  const match=/^(?:([0-9]{1,5}):)?([0-9]{1,5})(?:\/(?:tcp|udp))?$/u.exec(value);
  return !!match&&validPort(Number(match[2]))&&
    (match[1]===undefined||(allowPublished&&validPort(Number(match[1]))));
}

function inspectCompose(json,service,findings){
  if(!isRecord(json)||!isRecord(json.services)||Object.keys(json.services).length>100||own(json,'include')!==undefined)fail();
  const names=Object.keys(json.services);
  const key=service??(names.length===1?names[0]:undefined);
  const row=key===undefined?undefined:own(json.services,key);
  if(!isRecord(row)||own(row,'extends')!==undefined||own(row,'network_mode')!==undefined||
     (isRecord(row.build)&&own(row.build,'target')!==undefined))fail();
  const ports=row.ports??[],expose=row.expose??[];
  if(!Array.isArray(ports)||ports.length>128||!Array.isArray(expose)||expose.length>128||
     !ports.every(value=>validPort(value)||validShortPort(value,true)||
       isRecord(value)&&validPort(value.target))||
     !expose.every(value=>validPort(value)||validShortPort(value,false)))fail();
  const env=row.environment??{};
  if(!isRecord(env)||Object.keys(env).length>256)fail();
  for(const [name,value] of Object.entries(env)){
    if(!nameRe.test(name)||!(value===null||printable(value)))fail();
    if(value&&credential.test(name)&&!placeholder.test(value))findings.push(report('compose.json','LITERAL_CREDENTIAL_ENV',null,name));
  }
  if(row.user!==undefined&&row.user!==null&&(!printable(row.user)||!row.user))fail();
  return {entry:optCommand(row.entrypoint),cmd:optCommand(row.command),user:row.user??undefined,ports,expose};
}

export function packageContract(json,index){
  if(!isRecord(json)||!Array.isArray(json.packages)||!json.packages.length||json.packages.length>100)fail();
  const pkg=json.packages[index??(json.packages.length===1?0:-1)];
  if(!isRecord(pkg)||!isRecord(pkg.transport)||!['stdio','streamable-http','sse'].includes(pkg.transport.type)||
     (pkg.registryType!=='oci'&&pkg.transport.type!=='stdio'))fail();
  const meta=own(json,'_meta');
  const ext=isRecord(meta)?own(meta,section):undefined;
  let expected;
  if(ext!==undefined){
    if(!isRecord(ext)||!isRecord(ext.packageArgv))fail();
    expected=own(ext.packageArgv,String(index??0));
    if(expected!==undefined&&(!argv(expected)||!expected.length||!expected[0]))fail();
  }
  return {transport:pkg.transport.type,expected};
}

const nonRoot=user=>typeof user==='string'&&/^(?:[1-9]\d*|[A-Za-z_][A-Za-z0-9_-]*)(?::[A-Za-z0-9_-]+)?$/u.test(user)&&user.split(':')[0]!=='root';

export function check(contract,dockerText,composeJson,service){
  const findings=[];
  const docker=dockerText===undefined?undefined:inspectDocker(dockerText,findings);
  const compose=composeJson===undefined?undefined:inspectCompose(composeJson,service,findings);
  if(docker&&!nonRoot(docker.user))findings.push(report('Dockerfile','NON_ROOT_USER_NOT_DECLARED',docker.userLine));
  if(compose&&compose.user!==undefined&&!nonRoot(compose.user))findings.push(report('compose.json','NON_ROOT_COMPOSE_USER_NOT_VERIFIED'));
  if(compose&&!docker&&compose.user===undefined)findings.push(report('compose.json','NON_ROOT_COMPOSE_USER_NOT_VERIFIED'));
  if(contract.transport==='stdio'){
    for(const line of docker?.expose??[])findings.push(report('Dockerfile','STDIO_CONTAINER_EXPOSE',line));
    if(compose?.expose.length)findings.push(report('compose.json','STDIO_CONTAINER_EXPOSE'));
    if(compose?.ports.length)findings.push(report('compose.json','STDIO_HOST_PORT_PUBLISHED'));
  }else if(!docker?.expose.length&&!compose?.expose.length&&!compose?.ports.length){
    findings.push(report(compose?'compose.json':'Dockerfile','HTTP_PORT_NOT_DECLARED'));
  }
  if(contract.expected){
    const entry=compose?.entry!==undefined?compose.entry:docker?.entry;
    const args=compose?.cmd!==undefined?compose.cmd:compose?.entry!==undefined?[]:docker?.cmd;
    const file=compose&&(compose.entry!==undefined||compose.cmd!==undefined)?'compose.json':docker?'Dockerfile':'compose.json';
    if(!Array.isArray(entry)||!Array.isArray(args))findings.push(report(file,'RUNTIME_COMMAND_UNVERIFIABLE'));
    else if(JSON.stringify([...entry,...args])!==JSON.stringify(contract.expected))findings.push(report(file,'RUNTIME_COMMAND_MISMATCH'));
  }
  return findings;
}
