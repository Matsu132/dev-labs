const object = x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const name=/^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const part=/^[$_A-Za-z][$_A-Za-z0-9]*$/;
const path=x=>typeof x==='string'&&x.length>0&&x.length<=1024&&!/[\\:\p{Cc}]/u.test(x)
  &&x.split('/').every(s=>s&&s!=='.'&&s!=='..');

function readHeader(text){
  const lines=text.split(/\r\n|\n|\r/);
  const records=new Map();
  let active;
  for(const [i,line] of lines.entries()){
    const lineNumber=i+1;
    if(!line)break;
    if(lineNumber>512||Buffer.byteLength(line)>72)return {code:'MANIFEST_LINE_LIMIT',line:lineNumber};
    if(i===lines.length-1)return {code:'MANIFEST_LINE_NOT_TERMINATED',line:lineNumber};
    if(/[\x00-\x08\x0a-\x1f\x7f]/.test(line))return {code:'INVALID_MANIFEST_HEADER',line:lineNumber};
    if(line.startsWith(' ')){
      if(!active)return {code:'CONTINUATION_WITHOUT_HEADER',line:lineNumber};
      if(active.text.length+line.length-1>4096)return {code:'MANIFEST_VALUE_LIMIT',line:lineNumber};
      active.text+=line.slice(1);
      continue;
    }
    const delimiter=line.indexOf(': ');
    const field=line.slice(0,delimiter);
    if(delimiter<1||!name.test(field))return {code:'INVALID_MANIFEST_HEADER',line:lineNumber};
    const lower=field.toLowerCase();
    active={line:lineNumber,text:line.slice(delimiter+2)};
    const rows=records.get(lower)??[];
    rows.push(active);
    records.set(lower,rows);
  }
  return {records};
}

function readInventory(text){
  const value=decodeJson(text,'inventory');
  if(value.code)return value;
  const i=value.value;
  if(!object(i)||Object.keys(i).some(k=>!['layout','members'].includes(k))
    ||!['standard','special','unknown'].includes(i.layout)||!Array.isArray(i.members)||i.members.length>8192)return {code:'INVALID_INVENTORY'};
  const files=new Map();
  let supplementalLayout=false;
  for(const [index,row] of i.members.entries()){
    if(!object(row)||!['file','directory'].includes(row.kind))return {code:'INVALID_MEMBER',index};
    const n=row.kind==='directory'&&typeof row.path==='string'?row.path.replace(/\/$/,''):row.path;
    if(!path(n))return {code:'INVALID_MEMBER_PATH',index};
    if(n==='BOOT-INF/classes'||n.startsWith('BOOT-INF/classes/')||n==='WEB-INF/classes'||n.startsWith('WEB-INF/classes/')) supplementalLayout=true;
    const seen=files.get(n)??[];
    seen.push({index,kind:row.kind});
    files.set(n,seen);
  }
  return {layout:i.layout,files,supplementalLayout};
}

export function checkJarMainClass(manifestText,inventoryText){
  const header=readHeader(manifestText), data=readInventory(inventoryText);
  if(header.code)return header;
  if(data.code)return data;
  const candidates=header.records.get('main-class')??[];
  if(!candidates.length)return {state:'absent',findings:[{code:'MAIN_CLASS_HEADER_MISSING'}]};
  if(candidates.length!==1)return {state:'unconfirmed',findings:[{code:'DUPLICATE_MAIN_CLASS_HEADER',lines:candidates.map(x=>x.line)}]};
  const [main]=candidates;
  if(main.text.length>512||main.text.endsWith('.class')||!main.text.split('.').every(x=>part.test(x))){
    return {state:'unconfirmed',findings:[{code:'MAIN_CLASS_NAME_UNSUPPORTED',line:main.line}]};
  }
  const mr=header.records.get('multi-release')??[];
  if(mr.length>1)return {state:'unconfirmed',findings:[{code:'DUPLICATE_MULTI_RELEASE_HEADER',lines:mr.map(x=>x.line)}]};
  if(data.layout!=='standard')return {state:'unconfirmed',findings:[{code:'SPECIAL_LAYOUT_UNCONFIRMED',line:main.line}]};
  const plain=main.text.replaceAll('.','/')+'.class';
  const members=data.files.get(plain)??[];
  if(members.length>1)return {state:'unconfirmed',findings:[{code:'DUPLICATE_CLASS_MEMBER',line:main.line,indexes:members.map(x=>x.index)}]};
  if(members.length&&members[0].kind==='file')return {state:'matched',findings:[]};
  if(data.supplementalLayout)return {state:'unconfirmed',findings:[{code:'SPECIAL_LAYOUT_UNCONFIRMED',line:main.line}]};
  if(mr[0]?.text.toLowerCase()==='true' && [...data.files.keys()].some(x=>{
    const match=/^META-INF\/versions\/([1-9]\d*)\/(.+)$/.exec(x);
    return match&&Number(match[1])>=9&&match[2]===plain;
  }))return {state:'unconfirmed',findings:[{code:'VERSIONED_CLASS_ONLY_UNCONFIRMED',line:main.line}]};
  return {state:'missing',findings:[members.length?{code:'CLASS_MEMBER_NOT_FILE',line:main.line,index:members[0].index}
    :{code:'BASE_CLASS_NOT_LISTED',line:main.line}]};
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
