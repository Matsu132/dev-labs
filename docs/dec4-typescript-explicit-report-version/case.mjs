export function inspect(report) {
 if(!report||!Object.hasOwn(report,'version')) return 'VERSION_MISSING';
 if(report.version===1) return typeof report.ok==='boolean'?(report.ok?'PASS':'FAIL'):'INVALID_V1';
 if(report.version===2) return report.verdict==='pass'?'PASS':report.verdict==='fail'?'FAIL':'INVALID_V2';
 return 'VERSION_UNSUPPORTED';
}
