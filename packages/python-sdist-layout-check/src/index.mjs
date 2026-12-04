const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const path=x=>typeof x==='string'&&x.length>0&&x.length<=1024&&!/[\\:\p{Cc}]/u.test(x)
  &&x.split('/').every(s=>s&&s!=='.'&&s!=='..');
const name=/^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const metaName=/^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/;
const version=/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){0,15}$/;
const normalize=x=>x.toLowerCase().replace(/[-_.]+/g,'_');

function headers(text){
  const found=new Map();
  const selected=['metadata-version','name','version'];
  let previous;
  for(const [index,row] of text.split(/\r?\n/).entries()){
    const line=index+1;
    if(line>4096||row.length>2048)return {code:'PKG_INFO_HEADER_LIMIT'};
    if(!row)break;
    if(/^[ \t]/.test(row)){
      if(!previous)return {code:'INVALID_PKG_INFO_HEADER',line};
      if(selected.includes(previous))return {code:'UNSUPPORTED_FOLDED_IDENTITY_HEADER',line};
      continue;
    }
    const match=/^([!-9;-~]+):[ \t]*(.*)$/.exec(row);
    if(!match)return {code:'INVALID_PKG_INFO_HEADER',line};
    previous=match[1].toLowerCase();
    if(!selected.includes(previous))continue;
    if(found.has(previous))return {code:'DUPLICATE_PKG_INFO_IDENTITY_HEADER',line};
    found.set(previous,match[2].replace(/[ \t]+$/,''));
  }
  if(selected.some(k=>!found.has(k)))return {code:'PKG_INFO_IDENTITY_REQUIRED'};
  const identity=found.get('metadata-version');
  const metadataVersion=/^(?:1|2)\.(0|[1-9]\d{0,2})$/.exec(identity);
  if(!metadataVersion)return {code:'UNSUPPORTED_PKG_INFO_METADATA_VERSION'};
  if(identity.startsWith('1.')||Number(metadataVersion[1])<2)return {code:'PKG_INFO_METADATA_TOO_OLD'};
  const distribution=found.get('name'), release=found.get('version');
  if(distribution.length>128||!metaName.test(distribution)||release.length>128||!version.test(release))return {code:'UNSUPPORTED_PKG_INFO_IDENTITY'};
  return {distribution:normalize(distribution),release};
}

export function checkSdistLayout(snapshot, manifest){
  const meta=decodeJson(snapshot,'snapshot');
  if(meta.code)return meta;
  const x=meta.value;
  if(!object(x)||Object.keys(x).some(k=>!['format','filename','members'].includes(k))
    ||!['modern','legacy'].includes(x.format)||!path(x.filename)||x.filename.includes('/')
    ||!Array.isArray(x.members)||x.members.length>8192)return {code:'INVALID_SDIST_SNAPSHOT'};
  const map=new Map(), roots=new Set(), outside=[];
  for(const [index,row] of x.members.entries()){
    if(!object(row)||!['file','directory','symlink'].includes(row.kind))return {code:'INVALID_MEMBER',index};
    const entry=row.kind==='directory'&&typeof row.path==='string'?row.path.replace(/\/$/,''):row.path;
    if(!path(entry))return {code:'INVALID_MEMBER_PATH',index};
    const [root,...child]=entry.split('/');
    roots.add(root);
    if(!child.length&&row.kind!=='directory')outside.push(index);
    const rows=map.get(entry)??[];
    rows.push({index,kind:row.kind});
    map.set(entry,rows);
  }
  if(x.format==='legacy')return {state:'not-applicable',reason:'DECLARED_LEGACY_SDIST',findings:[]};
  const parts=/^([^-]+)-([^-]+)\.tar\.gz$/.exec(x.filename);
  if(!parts||parts[1].length>128||parts[2].length>128||!name.test(parts[1])||!version.test(parts[2]))return {code:'UNSUPPORTED_MODERN_SDIST_FILENAME'};
  const header=headers(manifest);
  if(header.code)return header;
  const root=parts[1]+'-'+parts[2];
  const findings=[];
  if(header.distribution!==parts[1])findings.push({code:'FILENAME_NAME_MISMATCH'});
  if(header.release!==parts[2])findings.push({code:'FILENAME_VERSION_MISMATCH'});
  if(!roots.size)findings.push({code:'TOP_LEVEL_ROOT_NOT_LISTED'});
  else if(roots.size>1)findings.push({code:'MULTIPLE_TOP_LEVEL_ROOTS',count:roots.size});
  if(roots.size&&!roots.has(root))findings.push({code:'TOP_LEVEL_ROOT_MISMATCH'});
  for(const index of outside)findings.push({code:'TOP_LEVEL_MEMBER_NOT_DIRECTORY',index});
  for(const member of ['PKG-INFO','pyproject.toml']){
    const rows=map.get(root+'/'+member)??[];
    if(!rows.length)findings.push({code:'REQUIRED_ROOT_MEMBER_MISSING',member});
    else if(rows.length!==1)findings.push({code:'REQUIRED_ROOT_MEMBER_DUPLICATE',member,indexes:rows.map(r=>r.index)});
    else if(rows[0].kind!=='file')findings.push({code:'REQUIRED_ROOT_MEMBER_NOT_FILE',member,index:rows[0].index});
  }
  return {state:findings.length?'findings':'matched',findings};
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
