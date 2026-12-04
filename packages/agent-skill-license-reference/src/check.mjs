import {lstat} from 'node:fs/promises';
import path from 'node:path';

const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const pathPart=/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/u;
const licenseFilename=/^(?:license|licence|copying|notice)(?:[._-][a-z0-9_.-]+)?$/iu;
const licenseExtension=/\.(?:txt|md|markdown|rst|license)$/iu;
const missing=e=>e?.code==='ENOENT'||e?.code==='ENOTDIR';

export async function checkLicense(metadata,rootInput){
  if(!record(metadata)||!Object.keys(metadata).every(k=>k==='license')||
     (Object.hasOwn(metadata,'license')&&(typeof metadata.license!=='string'||metadata.license.length>512))){
    throw Error('Invalid license metadata projection');
  }
  const value=metadata.license?.trim();
  if(!value||/\s/u.test(value)||/^[A-Za-z][A-Za-z0-9+.-]*:\/\//u.test(value))return 'NOT_A_FILE_REFERENCE';
  const parts=value.split('/');
  const last=parts.at(-1);
  if(!licenseFilename.test(last)&&!licenseExtension.test(last))return 'NOT_A_FILE_REFERENCE';
  if(parts.length>16||parts.some(part=>!pathPart.test(part)))return 'INVALID_LICENSE_FILE_REFERENCE';

  const root=path.resolve(rootInput);
  const fixture=await lstat(root);
  if(!fixture.isDirectory()||fixture.isSymbolicLink())throw Error('Expected regular fixture root');
  let current=root;
  for(const [index,part] of parts.entries()){
    current=path.join(current,part);
    let child;
    try{child=await lstat(current);}catch(e){if(missing(e))return 'LICENSE_FILE_MISSING';throw e;}
    if(child.isSymbolicLink())return 'LICENSE_FILE_NOT_REGULAR';
    if(index+1===parts.length)return child.isFile()?'LICENSE_FILE_PRESENT':'LICENSE_FILE_NOT_REGULAR';
    if(!child.isDirectory())return 'LICENSE_FILE_NOT_REGULAR';
  }
  throw Error('Empty license path');
}
