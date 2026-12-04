type Config={label?:string};
const defaults:Config={};
const explicit:Config={label:'green'};
const unset:{label?:string|undefined}={label:undefined};
export {defaults,explicit,unset};
