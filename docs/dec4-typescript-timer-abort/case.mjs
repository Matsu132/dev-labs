import {setTimeout} from 'node:timers/promises';
export function pause(ms,signal) { return setTimeout(ms,'ready',{signal}); }
