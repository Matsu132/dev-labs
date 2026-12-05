
#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { scanLogJsonl } from './scanner.js';
const file=process.argv[2];
if(!file||file==='--help'||file==='-h'){console.log('Usage: mcp-log-redaction-check <notifications.jsonl>');process.exit(file?0:2);}
try{
 const findings=scanLogJsonl(readFileSync(file,'utf8'));
 for(const f of findings)console.log(`${f.severity.toUpperCase()} ${f.rule} line=${f.line} path=${f.path}`);
 const errors=findings.filter(f=>f.severity==='error').length;
 console.log(`Scanned log notifications: ${findings.length} finding(s), ${errors} error(s)`);
 if(errors)process.exitCode=1;
}catch(error){console.error(error instanceof Error?error.message:'Unable to read input');process.exitCode=2;}
