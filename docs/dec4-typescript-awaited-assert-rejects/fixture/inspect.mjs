export async function inspect(record) {
 if(typeof record.label !== 'string') {
  const error=new TypeError('A fictional label is required.');
  error.code='EXAMPLE_LABEL_MISSING';
  throw error;
 }
 return { accepted:true };
}
