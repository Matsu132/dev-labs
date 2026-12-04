const entries: [string, string[]][] = [['\uE000', ['west']], ['\u{10000}', ['east', 'west']]];
const keys = entries.map(([key]) => key).sort();
if (keys[0] !== '\u{10000}') throw new Error('expected UTF-16 key order');
const values = new Map(entries);
const json = '{' + keys.map(key => JSON.stringify(key) + ':' + JSON.stringify(values.get(key))).join(',') + '}';
process.stdout.write(Buffer.from(json, 'utf8'));
