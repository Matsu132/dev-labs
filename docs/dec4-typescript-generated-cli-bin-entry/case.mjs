export function checkManifestEntry(declaration, files) {
 const target=declaration.bin?.['example-label'];
 if(target!=='./built/entry.mjs') return 'UNEXPECTED_ENTRY';
 const demo=files.get(target);
 if(demo===undefined) return 'ENTRY_MISSING';
 return demo.split(/\r?\n/,1)[0]==='#!/usr/bin/env node'?'READY':'SHEBANG_MISSING';
}
