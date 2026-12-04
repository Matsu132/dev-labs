import {label} from 'sample-colors/colors/green';
console.log(label);
try {await import('sample-colors/colors/private/lilac');}
catch (error) {console.log(error.code);}
