export function classify(report) {
 if(!Array.isArray(report?.findings)) return 'UNKNOWN';
 if(report.coverage==='checked') return report.findings.length?'FINDINGS':'CHECKED_CLEAN';
 if(report.findings.length) return 'UNKNOWN';
 if(report.coverage==='not-applicable') return 'NOT_APPLICABLE';
 if(report.coverage==='not-supported') return 'NOT_SUPPORTED';
 return 'UNKNOWN';
}
