type Key='default'|'extra';
const palette={default:'green',extra:'blue'} as const satisfies Record<Key,string>;
export const label:'green'=palette.default;
