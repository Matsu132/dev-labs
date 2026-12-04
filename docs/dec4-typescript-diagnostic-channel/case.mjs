import {channel} from 'node:diagnostics_channel';
export const status = channel('dev-labs.synthetic.color-status');
export function format(value) {
 const result=value.toUpperCase();
 if (status.hasSubscribers) status.publish({phase:'formatted'});
 return result;
}
