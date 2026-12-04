import {win32, posix} from 'node:path';
export function basename(record) {
 if(record.dialect==='windows') return win32.basename(record.text);
 if(record.dialect==='posix') return posix.basename(record.text);
 throw new TypeError('Unknown saved path dialect.');
}
