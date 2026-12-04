export function classify(record) {
 if (record.signal !== null) return 'TERMINATED';
 if (record.spawnError) return 'START_NOT_CONFIRMED';
 if (typeof record.stdout!=='string'||!record.stdout.trim()) return 'NO_REPORT';
 let report;
 try { report=JSON.parse(record.stdout); } catch { return 'BAD_REPORT'; }
 if (record.status===1&&report?.state==='fail') return 'CHECK_FAILED';
 if (record.status===0&&report?.state==='pass') return 'CHECK_PASSED';
 return 'UNCONFIRMED';
}