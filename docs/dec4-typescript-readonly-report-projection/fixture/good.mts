type Finding=Readonly<{id:number;code:string}>;
export function presentation(input:readonly Finding[]) {
 return [...input].sort((a,b)=>a.id-b.id).map(item=>({id:item.id,label:`Finding ${item.code}`}));
}
