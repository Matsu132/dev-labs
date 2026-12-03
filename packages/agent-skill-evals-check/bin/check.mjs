import {checkEvals} from '../src/index.ts';

try{
  const args=process.argv.slice(2);
  let requireEvals=false;
  let results;
  while(args[0]?.startsWith('--')){
    const flag=args.shift();
    if(flag==='--')break;
    if(flag==='--require-evals'&&!requireEvals)requireEvals=true;
    else if(flag==='--results'&&results===undefined&&args[0]&&!args[0].startsWith('--'))results=args.shift();
    else throw new Error();
  }
  if(args.length!==1||!args[0])throw new Error();
  const findings=checkEvals(args[0],{requireEvals,results});
  console.log(JSON.stringify({findings}));
  process.exitCode=findings.length?1:0;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_INPUT'}]}));
  process.exitCode=2;
}
