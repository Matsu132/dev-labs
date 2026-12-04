import readline from 'node:readline';

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const args = process.argv.slice(2);
for await (const stdin of input) {
  process.stdout.write(JSON.stringify({ args, stdin }) + '\n');
  break;
}
