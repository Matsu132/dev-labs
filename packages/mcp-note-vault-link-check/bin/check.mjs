import {readVault} from '../src/read-vault.mjs';
import {checkLinks} from '../src/check-links.mjs';

try{
  const args=process.argv.slice(2);
  const showPaths=args[0]==='--show-relative-paths';
  const [root,extra]=showPaths?args.slice(1):args;
  if(!root||extra!==undefined)throw new Error();
  const {exit,report}=checkLinks(readVault(root),showPaths);
  console.log(JSON.stringify(report));
  process.exitCode=exit;
}catch{
  console.log(JSON.stringify({findings:[{code:'INVALID_VAULT'}]}));
  process.exitCode=2;
}
