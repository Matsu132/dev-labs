import {promisify} from 'node:util';
export const store={label:'green',get(callback) { callback(null,this.label); }};
export const read=promisify(store.get.bind(store));
