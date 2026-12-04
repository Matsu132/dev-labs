export function compareHead(requested, saved) {
 if(typeof saved?.head_sha!=='string'||saved.head_sha==='') return 'HEAD_UNRECORDED';
 return saved.head_sha===requested?'EXACT_HEAD':'DIFFERENT_HEAD';
}
