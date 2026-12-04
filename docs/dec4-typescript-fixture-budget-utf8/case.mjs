export function fits(text, limit) {
 return Buffer.byteLength(text,'utf8') <= limit;
}
