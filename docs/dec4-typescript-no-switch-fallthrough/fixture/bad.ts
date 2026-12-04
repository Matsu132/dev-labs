export function label(input:string) {
 let result='other';
 switch(input) { case 'a': result='green'; case 'b': result='blue'; break; }
 return result;
}
