export function interpret(status, verdict) {
 if (status!==0&&status!==1) return 'UNKNOWN_EXIT';
 if (verdict!=='pass'&&verdict!=='fail') return 'UNKNOWN_VERDICT';
 if (status===0&&verdict==='pass') return 'PASS';
 if (status===1&&verdict==='fail') return 'FAIL';
 return 'CONTRACT_MISMATCH';
}
