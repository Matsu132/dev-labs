// Summarize saved SSE framing, without interpreting or retaining event data.
export function summarizeSse(source) {
  let commentLines=0;
  let dispatchedDataRecords=0;
  let hasData=false;
  const lines=source.split(/\r\n|\r|\n/);
  // split() adds a virtual empty string after a final terminator, not a blank SSE line.
  if(lines.at(-1)==='') lines.pop();
  for(const line of lines){
    if(line===''){
      if(hasData) dispatchedDataRecords++;
      hasData=false;
    }else if(line.startsWith(':')){
      commentLines++;
    }else{
      const colon=line.indexOf(':');
      const field=colon===-1?line:line.slice(0,colon);
      if(field==='data') hasData=true;
    }
  }
  return {commentLines,dispatchedDataRecords,unterminatedDataRecord:hasData};
}
