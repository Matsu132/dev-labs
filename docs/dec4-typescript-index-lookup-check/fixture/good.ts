declare const labels: {primary:string;[key:string]:string};
const known:string=labels.primary;
const option=labels['chosen'];
export const chosen=option===undefined?known:option;
