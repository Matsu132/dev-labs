type Finding=Readonly<{id:number;code:string}>;
export function presentation(input: readonly Finding[]) { input[0].code='replacement'; return input.sort(); }
