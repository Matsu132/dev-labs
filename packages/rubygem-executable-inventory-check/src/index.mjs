const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>Object.hasOwn(o,k);
const range=(x,n)=>Array.isArray(x)&&x.length<=n;
const relative=x=>typeof x==='string'&&x.length>0&&x.length<=1024&&!/[\\:\p{Cc}]/u.test(x)
  &&x.split('/').every(s=>s&&s!=='.'&&s!=='..');
const execName=x=>typeof x==='string'&&x.trim()===x&&/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(x);

export function checkExecutables(metadata, inventory){
  const m=decodeJson(metadata,'metadata'), i=decodeJson(inventory,'inventory');
  if(m.code)return m;
  if(i.code)return i;
  const spec=m.value;
  if(!object(spec)||Object.keys(spec).some(k=>!['executables','bindir'].includes(k))
    ||!range(spec.executables,512))return {code:'INVALID_METADATA'};
  const bindir=own(spec,'bindir')?spec.bindir:'bin';
  if(bindir!=='.'&&!relative(bindir))return {code:'UNSUPPORTED_BINDIR'};
  if(!range(i.value,8192))return {code:'INVALID_INVENTORY'};
  const members=new Map();
  for(const [index,row] of i.value.entries()){
    if(!object(row)||!['file','directory','symlink'].includes(row.kind))return {code:'INVALID_MEMBER',index};
    const path=row.kind==='directory'&&typeof row.path==='string'?row.path.replace(/\/$/,''):row.path;
    if(!relative(path))return {code:'INVALID_MEMBER_PATH',index};
    const rows=members.get(path)??[];
    rows.push({index,kind:row.kind});
    members.set(path,rows);
  }
  const bindirSource=own(spec,'bindir')?'explicit':'default';
  if(!spec.executables.length)return {state:'not-applicable',bindirSource,findings:[]};
  const seen=new Map(), findings=[];
  for(const [execIndex,name] of spec.executables.entries()){
    if(typeof name==='string'&&/[\\/]/.test(name)){
      findings.push({code:'EXECUTABLE_MUST_BE_BASENAME',execIndex});continue;
    }
    if(!execName(name)){
      findings.push({code:'EXECUTABLE_NAME_UNSUPPORTED',execIndex});continue;
    }
    if(seen.has(name)){
      findings.push({code:'DUPLICATE_EXECUTABLE',execIndex,firstExecIndex:seen.get(name)});continue;
    }
    seen.set(name,execIndex);
    const rows=members.get(bindir==='.'?name:bindir+'/'+name)??[];
    if(!rows.length)findings.push({code:'EXECUTABLE_MEMBER_MISSING',execIndex});
    else if(rows.length!==1)findings.push({code:'EXECUTABLE_MEMBER_DUPLICATE',execIndex,memberIndexes:rows.map(x=>x.index)});
    else if(rows[0].kind!=='file')findings.push({code:'EXECUTABLE_MEMBER_NOT_FILE',execIndex,memberIndex:rows[0].index});
  }
  return {state:findings.length?'findings':'matched',bindirSource,findings};
}

function decodeJson(text, input) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return {code: 'INVALID_JSON', input};
  }
  // The main parser validates syntax; the lexical pass checks object keys before
  // last-value normalization could hide duplicate markers (including escapes).
  const lexemes = /"(?:[^"\\]|\\.)*"|[{}\[\]:]/g;
  const frames = [];
  for (const token of text.matchAll(lexemes)) {
    const t = token[0];
    if (t === '{' || t === '[') {
      frames.push(t === '{' ? new Set() : null);
      if (frames.length > 64) return {code: 'JSON_NESTING_LIMIT', input};
    } else if (t === '}' || t === ']') {
      frames.pop();
    } else if (t[0] === '"' && frames.at(-1)) {
      let at = token.index + t.length;
      while (at < text.length && /[ \t\r\n]/.test(text[at])) at++;
      if (text[at] === ':') {
        const key = JSON.parse(t);
        const keys = frames.at(-1);
        if (keys.has(key)) return {code: 'DUPLICATE_JSON_PROPERTY', input};
        keys.add(key);
      }
    }
  }
  return {value};
}
