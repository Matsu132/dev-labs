export function label(position) {
 if(position.kind==='record-index') return {kind:'record-index',index:position.index};
 if(position.kind==='utf16-source') return {kind:'source-display',line:position.line+1,column:position.character+1,columnUnit:'UTF-16'};
 throw new TypeError('Unknown position type');
}
