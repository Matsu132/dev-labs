export function explanation(value:unknown):string {
 try {throw value;} catch (error) { return error instanceof Error ? error.message : 'Unknown cause'; }
}
