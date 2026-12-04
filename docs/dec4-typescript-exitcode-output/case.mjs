const ok=process.argv[2]==='yes';
console.log(JSON.stringify({ok}));
if(!ok) {
 console.error('The synthetic label was not accepted.');
 process.exitCode=1;
}
