const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>Object.hasOwn(o,k);
const literal=x=>typeof x==='string'&&x.length>0&&x.length<=512&&!/[\\:!*?[\]{}\p{Cc}]/u.test(x)
  &&x.split('/').every(s=>s&&s!=='.'&&s!=='..');
const match=(path,rule)=>(!rule.descendantsOnly&&path===rule.path)||path.startsWith(rule.path+'/');

function rules(value,kind){
  if(!Array.isArray(value)||value.length>256)return;
  const entries=[];
  for(const [ruleIndex,raw] of value.entries()){
    if(typeof raw!=='string')return;
    const neg=raw.startsWith('!');
    const path=(neg?raw.slice(1):raw).replace(/^\.\//,'').replace(/\/$/,'');
    if(!literal(path)||neg&&kind!=='exclude')return {unsupported:ruleIndex};
    entries.push({path,neg,descendantsOnly:raw.endsWith('/')});
  }
  return {entries};
}

function evaluate(row,includes,exclusions){
  const selected=includes.some(x=>match(row.path,x));
  const excluded=exclusions.some(x=>!x.neg&&match(row.path,x));
  const restored=exclusions.some(x=>x.neg&&match(row.path,x));
  if(restored&&excluded)return 'LITERAL_RULE_CONFLICT_UNCONFIRMED';
  if(includes.length&&restored)return 'INCLUDE_NEGATION_INTERACTION_UNCONFIRMED';
  if(includes.length&&!selected)return 'OUTSIDE_PUBLISH_INCLUDE';
  if(excluded)return 'EXCLUDED_BY_PUBLISH_RULE';
  if(row.gitignored===undefined||row.gitignored===null)return 'IGNORE_EVIDENCE_UNCONFIRMED';
  if(includes.length&&row.gitignored)return 'INCLUDE_IGNORE_INTERACTION_UNCONFIRMED';
  if(row.gitignored)return restored?'REINCLUDED_BY_PUBLISH_RULE':'EXCLUDED_BY_SAVED_IGNORE';
  return selected?'SELECTED_BY_PUBLISH_INCLUDE':'SELECTED_BY_BASELINE';
}

export function checkPublishLiterals(configText,fixtureText){
  const c=decodeJson(configText,'config'),f=decodeJson(fixtureText,'fixture');
  if(c.code)return c;
  if(f.code)return f;
  const config=c.value, fixture=f.value;
  if(!object(config))return {code:'INVALID_CONFIG'};
  if(!object(fixture)||!['jsr','deno'].includes(fixture.profile)||!Array.isArray(fixture.files)||!fixture.files.length||fixture.files.length>4096
    ||Object.keys(fixture).some(k=>!['profile','files'].includes(k)))return {code:'INVALID_FIXTURE'};
  const seen=new Set();
  for(const [index,row] of fixture.files.entries()){
    if(!object(row)||!literal(row.path)||seen.has(row.path)||Object.keys(row).some(k=>!['path','gitignored'].includes(k))
      ||(row.gitignored!==undefined&&row.gitignored!==null&&typeof row.gitignored!=='boolean'))return {code:'INVALID_CANDIDATE',index};
    seen.add(row.path);
  }
  const {profile}=fixture;
  const unconfirmed=(code,extra={})=>({profile,state:'unconfirmed',outcomes:[],findings:[{code,...extra}]});
  const scoped=own(config,'publish');
  if(own(config,'include')||own(config,'exclude')){
    return unconfirmed(scoped?'MIXED_RULE_SCOPES_UNCONFIRMED':'TOP_LEVEL_RULE_SCOPE_UNCONFIRMED');
  }
  if(scoped&&!object(config.publish))return {code:'INVALID_PUBLISH_CONFIG'};
  const pub=config.publish??{};
  const sets={};
  for(const field of ['include','exclude']){
    const list=own(pub,field)?pub[field]:[];
    const result=rules(list,field);
    if(!result)return {code:'INVALID_RULE_LIST',field};
    if(result.unsupported!==undefined)return unconfirmed('UNSUPPORTED_RULE_PATTERN',{field,ruleIndex:result.unsupported});
    sets[field]=result.entries;
  }
  if(own(pub,'include')&&!sets.include.length)return unconfirmed('EMPTY_EXPLICIT_INCLUDE_UNCONFIRMED');
  const outcomes=[],findings=[];
  for(const [index,row] of fixture.files.entries()){
    const code=evaluate(row,sets.include,sets.exclude);
    const result={code,index};
    outcomes.push(result);
    if(code.endsWith('_UNCONFIRMED'))findings.push(result);
  }
  return {profile,state:findings.length?'unconfirmed':'classified',ruleSource:scoped?'publish':'no-publish-rules',outcomes,findings};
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
