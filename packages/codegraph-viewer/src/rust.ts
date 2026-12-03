import {writeFile} from 'node:fs/promises';
import {buildRustGraph} from './rust-graph.js';

const [directory, output, ...extra]=process.argv.slice(2);
if(!directory||extra.length||(output!==undefined&&!output.endsWith('.json'))){
  console.error('Usage: node dist/rust.js <crate-source-directory> [output.json]');
  process.exitCode=2;
}else{
  try{
    const report=JSON.stringify(await buildRustGraph(directory),null,2)+'\n';
    if(output)await writeFile(output,report,{flag:'wx',mode:0o600});
    else process.stdout.write(report);
  }catch{
    console.error('Unable to build Rust graph: check the crate layout, scan limits, or output file.');
    process.exitCode=2;
  }
}
