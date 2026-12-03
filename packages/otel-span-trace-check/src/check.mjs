const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const validId=(value,length)=>typeof value==='string'&&value.length===length&&
  /^[0-9a-f]+$/i.test(value)&&!/^[0]+$/.test(value);
const valueText=(value,limit)=>typeof value==='string'&&value.trim().length>0&&value.length<=limit;
const uint64Max=(1n<<64n)-1n;
const nanos=value=>typeof value==='string'&&/^[0-9]{1,20}$/.test(value)&&BigInt(value)<=uint64Max;
const invalid=row=>[{code:'INVALID_FIXTURE',row}];

function normalize(span,row){
  if(!record(span)||!validId(span.traceId,32)||!validId(span.spanId,16)||!valueText(span.name,256)||
    !nanos(span.startTimeUnixNano)||!nanos(span.endTimeUnixNano)||
    (span.parentSpanId!==undefined&&!validId(span.parentSpanId,16))||
    (span.mcpToolCall!==undefined&&typeof span.mcpToolCall!=='boolean')||
    (span.attributes!==undefined&&!record(span.attributes)))return;
  const correlation=span.attributes?.correlationId;
  if(correlation!==undefined&&!valueText(correlation,128))return;
  return {row,trace:span.traceId.toLowerCase(),id:span.spanId.toLowerCase(),
    parent:span.parentSpanId?.toLowerCase(),start:BigInt(span.startTimeUnixNano),
    end:BigInt(span.endTimeUnixNano),tool:span.mcpToolCall===true,correlation};
}

export function checkSpans(input){
  if(!record(input)||!Array.isArray(input.spans)||input.spans.length>2000)return invalid(null);
  const normalized=[];
  const traces=new Map();
  const findings=[];
  const add=(code,row)=>findings.push({code,row});
  for(let row=0;row<input.spans.length;row++){
    const span=normalize(input.spans[row],row);
    if(!span)return invalid(row);
    let trace=traces.get(span.trace);
    if(!trace){
      trace={spans:new Map(),ambiguous:new Set(),correlations:new Map()};
      traces.set(span.trace,trace);
    }
    if(trace.spans.has(span.id)){
      add('DUPLICATE_SPAN',row);
      trace.ambiguous.add(span.id);
    }else trace.spans.set(span.id,span);
    if(span.correlation!==undefined){
      const correlated=trace.correlations.get(span.correlation)??new Set();
      correlated.add(span.id);
      trace.correlations.set(span.correlation,correlated);
    }
    normalized.push(span);
  }
  for(const span of normalized){
    const trace=traces.get(span.trace);
    if(span.end<span.start)add('END_BEFORE_START',span.row);
    if(span.parent!==undefined){
      const parent=trace.spans.get(span.parent);
      if(!parent)add('MISSING_PARENT',span.row);
      else if(!trace.ambiguous.has(span.parent)&&parent.end>=parent.start&&span.end>=span.start&&
        (span.start<parent.start||span.end>parent.end))add('OUTSIDE_PARENT_INTERVAL',span.row);
    }
    if(span.tool&&(span.correlation===undefined||trace.correlations.get(span.correlation).size<2)){
      add('ORPHAN_TOOL_SPAN',span.row);
    }
  }
  return findings.sort((a,b)=>a.row-b.row||(a.code<b.code?-1:a.code>b.code?1:0));
}
