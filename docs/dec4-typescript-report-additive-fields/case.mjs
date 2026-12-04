export function project(report) {
 if(report?.version!==1) return {status:'UNSUPPORTED_VERSION'};
 if(!Object.hasOwn(report,'count')) return {status:'MISSING_COUNT'};
 if(!Number.isSafeInteger(report.count)||report.count<0) return {status:'INVALID_COUNT'};
 return {status:'ACCEPTED',count:report.count};
}
