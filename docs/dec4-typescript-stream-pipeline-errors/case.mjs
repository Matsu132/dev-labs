import { Readable, Writable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
export function labels(values, accept, onLabel) {
  const upper = new Transform({objectMode:true, transform(value, _, cb) {
    if (!accept(value)) return cb(new Error('Unrecognized fictional label'));
    cb(null, value.toUpperCase());
  }});
  const collector = new Writable({objectMode:true, write(value, _, cb) { onLabel(value); cb(); }});
  return pipeline(Readable.from(values),upper,collector);
}
