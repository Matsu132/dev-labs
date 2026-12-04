type Code='OK'|'MISSING';
function known(code:Code) {
 switch(code) { case 'OK':return 'ACCEPTED'; case 'MISSING':return 'FINDING'; }
 const exhaustive:never=code;
 return exhaustive;
}
export function interpret(code:unknown) {return code==='OK'||code==='MISSING'?known(code):'UNKNOWN_CODE';}
