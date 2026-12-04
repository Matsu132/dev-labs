type Code='OK'|'MISSING'|'SKIPPED';
export function known(code:Code) {
 switch(code) {case 'OK':return 'ACCEPTED';case 'MISSING':return 'FINDING';}
 const exhaustive:never=code;
 return exhaustive;
}
