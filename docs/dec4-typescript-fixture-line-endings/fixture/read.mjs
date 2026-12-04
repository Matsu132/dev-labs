import {Readable} from 'node:stream';
import {createInterface} from 'node:readline';
export async function lines(text) {
 const result=[];
 for await (const line of createInterface({input:Readable.from([text]),crlfDelay:Infinity,terminal:false})) result.push(line);
 return result;
}
