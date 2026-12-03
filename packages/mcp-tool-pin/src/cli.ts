import {readFileSync} from 'node:fs';
import {matchesPin, type ToolPin} from './index.js';

function text(value: unknown): value is string {
 return typeof value === 'string' && value.trim().length > 0;
}

function approvedPin(value: unknown): value is ToolPin {
 if(value === null || typeof value !== 'object' || Array.isArray(value))return false;
 const pin = value as Record<string, unknown>;
 return Object.hasOwn(pin,'server') && text(pin.server) &&
  Object.hasOwn(pin,'name') && text(pin.name) &&
  Object.hasOwn(pin,'digest') && typeof pin.digest === 'string' &&
  pin.digest.length === 64 && /^[0-9a-f]+$/.test(pin.digest);
}

function verify(args: string[]): 'match' | 'changed' | 'invalid_input' {
 const [flag, server, pinPath, candidatePath] = args;
 if(args.length !== 4 || flag !== '--server' || !text(server) || !pinPath || !candidatePath)return 'invalid_input';
 try {
  const pin: unknown = JSON.parse(readFileSync(pinPath,'utf8'));
  if(!approvedPin(pin))return 'invalid_input';
  const candidate: Parameters<typeof matchesPin>[2] = JSON.parse(readFileSync(candidatePath,'utf8'));
  // The server argument comes from the trusted caller, never from the candidate or pin.
  return matchesPin(pin,server,candidate) ? 'match' : 'changed';
 } catch {
  return 'invalid_input';
 }
}

const status = verify(process.argv.slice(2));
const report = JSON.stringify({status});
if(status === 'invalid_input')console.error(report);
else console.log(report);
process.exitCode = status === 'match' ? 0 : status === 'changed' ? 1 : 2;
