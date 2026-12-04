const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const digest=/^[0-9a-f]{64}$/u;
const version=v=>typeof v==='string'&&!!v.trim()&&[...v].length<=128&&!/[\u0000-\u001f\u007f]/u.test(v);
export function readSnapshot(value){
  if(!record(value)||!Object.keys(value).every(k=>k==='version'||k==='contentFingerprint')||
     typeof value.contentFingerprint!=='string'||!digest.test(value.contentFingerprint)||
     (Object.hasOwn(value,'version')&&!version(value.version)))throw Error('Invalid saved snapshot');
  return {contentFingerprint:value.contentFingerprint,version:value.version};
}
export function classify(before,after){
  if(before.version===undefined||after.version===undefined)return 'NOT_APPLICABLE';
  const contentChanged=before.contentFingerprint!==after.contentFingerprint;
  const versionChanged=before.version!==after.version;
  if(contentChanged)return versionChanged?'BOTH_CHANGED':'CONTENT_CHANGED_ONLY';
  return versionChanged?'VERSION_CHANGED_ONLY':'UNCHANGED';
}
