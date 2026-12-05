export function decode(parts) {
 const decoder=new TextDecoder('utf-8',{fatal:true});
 return parts.map(part=>decoder.decode(part,{stream:true})).join('') + decoder.decode();
}
