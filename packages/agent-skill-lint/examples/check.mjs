import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/lint-skill.mjs', import.meta.url));
const skill = fileURLToPath(new URL('./example-skill', import.meta.url));
const result = spawnSync(process.execPath, [cli, skill], { encoding: 'utf8' });
process.stdout.write(result.stdout);
process.exitCode = result.status ?? 2;
