const codes=['OK','MISSING'] as const;
export type Code=typeof codes[number];
export const schema={type:'string',enum:[...codes]};
