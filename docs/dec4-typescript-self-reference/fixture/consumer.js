import {color} from 'synthetic-colors';
import {count} from 'synthetic-colors/palette';
import {label} from './internal.js';
console.log(JSON.stringify([color,count,label]));
try {
  await import('synthetic-colors/internal.js');
} catch (error) {
  console.log(error.code);
}
