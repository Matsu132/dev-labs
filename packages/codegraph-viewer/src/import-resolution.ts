import {buildGraph,type ImportResolutionTrace} from './index.js';
import {resultEnvelope} from './query.js';

const usage='Usage: node dist/import-resolution.js <source-directory> <indexed-file> <ordinal> [--exclude-dir <directory>]...';

try{
  const args=process.argv.slice(2),[root,file,rawOrdinal]=args;
  const ordinal=Number(rawOrdinal);
  if(!root||!file||!rawOrdinal||!/^[1-9][0-9]*$/.test(rawOrdinal)||!Number.isSafeInteger(ordinal)||
    args.length>35||(args.length-3)%2!==0)throw Error(usage);
  const excludeDirs:string[]=[];
  for(let i=3;i<args.length;i+=2){
    if(args[i]!=='--exclude-dir'||!args[i+1]||args[i+1].startsWith('--'))throw Error(usage);
    excludeDirs.push(args[i+1]);
  }
  let trace:ImportResolutionTrace|undefined;
  const graph=await buildGraph(root,{excludeDirs,traceImport:{file,ordinal,receive:result=>{trace=result;}}})
    .catch(()=>{throw Error('Unable to build the bounded local graph');});
  if(!graph.nodes.some(node=>node.id===file))throw Error('Unknown indexed file');
  if(!trace)throw Error('No supported literal import at that ordinal');
  const envelope=resultEnvelope(trace);
  if(envelope.isError)throw Error('Import resolution exceeds the 16 KiB response budget');
  process.stdout.write(envelope.content[0].text+'\n');
}catch(error){
  console.error(error instanceof Error?error.message:'Import resolution lookup failed');
  process.exitCode=1;
}
