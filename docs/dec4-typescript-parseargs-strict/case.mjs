import {parseArgs} from 'node:util';
export function parse(args) {
  return parseArgs({args,strict:true,options:{label:{type:'string'},all:{type:'boolean',short:'a'}}}).values;
}
