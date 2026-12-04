const anchor='$'+'{locale}';
const defaults={resources:'mcpb-resources/'+anchor+'.json',default_locale:'en-US'};
const groups=['tools','prompts'];
const scalars=['description','long_description','display_name'];
const allowed=[...scalars,...groups,'keywords','author'];
const object=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const own=(o,k)=>Object.hasOwn(o,k);
const limit=(x,n)=>Array.isArray(x)&&x.length<=n;
const name=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!/[\p{Cc}]/u.test(x);
const translated=x=>typeof x==='string'&&x.length<=16384;
const relative=x=>typeof x==='string'&&x.length>0&&x.length<=512&&!/[\\:%*?#{}\p{Cc}]/u.test(x)
  && x.split('/').every(s=>s&&s!=='.'&&s!=='..');

function locale(tag) {
  if (typeof tag!=='string'||tag.length>80||!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(tag)) return;
  try{return Intl.getCanonicalLocales(tag)[0];}catch{return undefined;}
}

function conditions(manifest) {
  if (!object(manifest) || (manifest.manifest_version??manifest.dxt_version)!=='0.4') return {code:'UNSUPPORTED_MANIFEST_PROFILE'};
  if (own(manifest,'localization') && !object(manifest.localization)) return {code:'INVALID_LOCALIZATION'};
  const value=manifest.localization??{};
  if (Object.keys(value).some(k=>!own(defaults,k))) return {code:'INVALID_LOCALIZATION'};
  const chosenDefault=own(value,'default_locale')?value.default_locale:defaults.default_locale;
  const canonicalDefault=locale(chosenDefault);
  if (!canonicalDefault) return {code:'DEFAULT_LOCALE_UNSUPPORTED'};
  const template=own(value,'resources')?value.resources:defaults.resources;
  if (typeof template!=='string'||template.length>512||template.split(anchor).length!==2
    ||!relative(template.replace(anchor,'sample'))||!template.endsWith('.json')) return {code:'RESOURCE_TEMPLATE_UNSUPPORTED'};
  return {canonicalDefault,template};
}

function readBase(manifest,findings) {
  const result={};
  for (const group of groups) {
    const rows=own(manifest,group)?manifest[group]:[];
    if (!limit(rows,512)) return {code:'INVALID_BASE_DECLARATIONS',group};
    const entries=new Map();
    for (const [index,row] of rows.entries()) {
      if (!object(row)||!name(row.name)) return {code:'INVALID_BASE_DECLARATION',group,index};
      if (entries.has(row.name)) findings.push({code:'DUPLICATE_BASE_DECLARATION',group,index,firstIndex:entries.get(row.name)});
      else entries.set(row.name,index);
    }
    result[group]=entries;
  }
  return result;
}

function inspectOverrides(overrides,base,localeIndex,findings) {
  if (!object(overrides)) {findings.push({code:'INVALID_OVERRIDES',localeIndex});return;}
  if (Object.keys(overrides).some(k=>!allowed.includes(k))) findings.push({code:'UNSUPPORTED_OVERRIDE_FIELD',localeIndex});
  for (const k of scalars) {
    if (own(overrides,k) && !translated(overrides[k])) findings.push({code:'INVALID_TRANSLATED_VALUE',field:k,localeIndex});
  }
  if (own(overrides,'author') && (!object(overrides.author) || Object.keys(overrides.author).length!==1 || !translated(overrides.author.name))) {
    findings.push({code:'INVALID_TRANSLATED_VALUE',field:'author',localeIndex});
  }
  if (own(overrides,'keywords') && (!limit(overrides.keywords,128)||!overrides.keywords.every(translated))) {
    findings.push({code:'INVALID_TRANSLATED_VALUE',field:'keywords',localeIndex});
  }
  for (const group of groups) {
    if (!own(overrides,group)) continue; // Partial locale resource files are normal.
    const rows=overrides[group];
    if (!limit(rows,512)) {findings.push({code:'INVALID_TRANSLATED_DECLARATIONS',group,localeIndex});continue;}
    const seen=new Map();
    for (const [index,row] of rows.entries()) {
      if (!object(row)||!name(row.name)||!translated(row.description)||Object.keys(row).some(k=>!['name','description'].includes(k))) {
        findings.push({code:'INVALID_TRANSLATED_DECLARATION',group,index,localeIndex});
        continue;
      }
      if (seen.has(row.name)) findings.push({code:'DUPLICATE_TRANSLATED_DECLARATION',group,index,localeIndex,firstIndex:seen.get(row.name)});
      else {
        seen.set(row.name,index);
        if (!base[group].has(row.name)) findings.push({code:'ORPHAN_TRANSLATED_DECLARATION',group,index,localeIndex});
      }
    }
  }
}

export function checkLocalization(manifestText,ledgerText) {
  const m=decodeJson(manifestText,'manifest'), r=decodeJson(ledgerText,'locale-ledger');
  if (m.code) return m;
  if (r.code) return r;
  const conf=conditions(m.value);
  if (conf.code) return conf;
  if (!object(r.value)||Object.keys(r.value).some(k=>k!=='locales')||!limit(r.value.locales,128)) return {code:'INVALID_LOCALE_LEDGER'};
  const findings=[], base=readBase(m.value,findings);
  if (base.code) return base;
  const tags=new Map(), paths=new Map();
  for (const [localeIndex,row] of r.value.locales.entries()) {
    if (!object(row)||Object.keys(row).some(k=>!['locale','resourcePath','overrides'].includes(k))) return {code:'INVALID_LOCALE_ROW',localeIndex};
    const tag=locale(row.locale);
    if (!tag) {findings.push({code:'RESOURCE_LOCALE_UNSUPPORTED',localeIndex});continue;}
    if (tags.has(tag)) findings.push({code:'DUPLICATE_LOCALE',localeIndex,firstLocaleIndex:tags.get(tag)});
    else tags.set(tag,localeIndex);
    if (tag===conf.canonicalDefault) findings.push({code:'DEFAULT_LOCALE_RESOURCE_REDUNDANT',localeIndex});
    if (!relative(row.resourcePath)) findings.push({code:'RESOURCE_PATH_UNSUPPORTED',localeIndex});
    else {
      if (paths.has(row.resourcePath)) findings.push({code:'DUPLICATE_RESOURCE_PATH',localeIndex,firstLocaleIndex:paths.get(row.resourcePath)});
      else paths.set(row.resourcePath,localeIndex);
      if (row.resourcePath!==conf.template.replace(anchor,row.locale)) findings.push({code:'RESOURCE_PATH_MISMATCH',localeIndex});
    }
    inspectOverrides(row.overrides,base,localeIndex,findings);
  }
  return {localesChecked:r.value.locales.length,findings};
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
