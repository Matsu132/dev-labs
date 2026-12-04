const object=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const portableName=value=>typeof value==='string'&&value.length>=1&&value.length<=128&&
  !/[^A-Za-z0-9._-]/.test(value);
const fields=new Set(['name','title','description','inputSchema','outputSchema','annotations']);
const invalid=()=>({exit:2,findings:[{code:'INVALID_EXPORT'}]});
function origin(value){
  if(typeof value!=='string'||value.length>2048)return false;
  try{
    const url=new URL(value);
    return (url.protocol==='https:'||url.protocol==='http:')&&url.origin===value;
  }catch{return false;}
}
function inputSchema(value){
  return object(value)&&(!Object.hasOwn(value,'type')||value.type==='object')&&
    (!Object.hasOwn(value,'properties')||object(value.properties));
}

export function lintRegistration(input){
  if(!object(input)||!origin(input.origin)||!Array.isArray(input.tools)||input.tools.length>256||
    Object.keys(input).some(key=>key!=='origin'&&key!=='tools'))return invalid();
  const findings=[],names=new Map();
  for(const [tool,descriptor] of input.tools.entries()){
    if(!object(descriptor)){
      findings.push({code:'INVALID_DESCRIPTOR',tool});
      continue;
    }
    const name=portableName(descriptor.name)?descriptor.name:undefined;
    const at=name===undefined?{tool}:{tool,name};
    if(name===undefined)findings.push({code:'INVALID_TOOL_NAME',tool});
    else if(names.has(name))findings.push({code:'DUPLICATE_TOOL_NAME',...at,previousTool:names.get(name)});
    else names.set(name,tool);
    if(typeof descriptor.description!=='string'||!descriptor.description.trim()){
      findings.push({code:'MISSING_DESCRIPTION',...at});
    }
    if(Object.hasOwn(descriptor,'inputSchema')&&!inputSchema(descriptor.inputSchema)){
      findings.push({code:'INVALID_INPUT_SCHEMA',...at});
    }
    if(Object.keys(descriptor).some(key=>!fields.has(key))){
      findings.push({code:'UNSUPPORTED_DESCRIPTOR_FIELD',...at});
    }
  }
  return {exit:findings.length?1:0,findings};
}
