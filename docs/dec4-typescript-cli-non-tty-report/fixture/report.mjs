export function formatDiagnostic(text, isTTY) {return isTTY?'\u001b[1m'+text+'\u001b[0m':text;}
if(import.meta.main) {
 console.log(JSON.stringify({ok:true}));
 console.error(formatDiagnostic('synthetic row checked',process.stderr.isTTY===true));
}
