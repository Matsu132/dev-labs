import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,mkdirSync,writeFileSync,readdirSync,existsSync,rmSync} from 'node:fs';
test("npm-pack-offline-dry-run",()=>{
 const temp=mkdtempSync(join(tmpdir(),'pack-example-'));
try {
 const root=join(temp,'package');
 mkdirSync(root);
 const pkg={name:'example-offline-colors',version:'1.0.0',private:true,files:['entry.mjs'],scripts:{prepack:'node marker.mjs'}};
 writeFileSync(join(root,'package.json'),JSON.stringify(pkg));
 writeFileSync(join(root,'entry.mjs'),"export const label='green';\n");
 writeFileSync(join(root,'marker.mjs'),"import {writeFileSync} from 'node:fs'; writeFileSync('hook-ran','yes');\n");
 const r=spawnSync('npm',['pack','--dry-run','--json','--offline','--ignore-scripts','--cache',join(temp,'cache')],{cwd:root,encoding:'utf8',env:{...process.env,npm_config_audit:'false',npm_config_fund:'false',npm_config_update_notifier:'false'}});
 assert.equal(r.status,0,r.stderr);
 const [{files}]=JSON.parse(r.stdout);
 assert.ok(files.some(entry=>entry.path==='entry.mjs'));
 assert.ok(!files.some(entry=>entry.path==='marker.mjs'));
 assert.ok(!readdirSync(root).some(file=>file.endsWith('.tgz')));
 assert.equal(existsSync(join(root,'hook-ran')),false);
} finally {rmSync(temp,{recursive:true,force:true});}
});
