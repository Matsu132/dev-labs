export function explanation(value:unknown):string {
 try {throw value;} catch (error) { return error.message; }
}
