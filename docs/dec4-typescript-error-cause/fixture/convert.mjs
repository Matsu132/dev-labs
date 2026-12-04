export function convert(read) {
  try { return read(); }
  catch (cause) { throw new Error('Cannot read the synthetic label.', { cause }); }
}
