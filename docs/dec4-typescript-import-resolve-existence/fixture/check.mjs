import { existsSync } from 'node:fs';
export function observe() {
 return ['./exists.txt','./missing.txt'].map(specifier => {
  const url=new URL(import.meta.resolve(specifier));
  return { protocol:url.protocol, exists:existsSync(url) };
 });
}
