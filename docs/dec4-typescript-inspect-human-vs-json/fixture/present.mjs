import {inspect} from 'node:util';
export const human = value => inspect(value,{sorted:true,colors:false});
export const machine = value => JSON.stringify(value);
