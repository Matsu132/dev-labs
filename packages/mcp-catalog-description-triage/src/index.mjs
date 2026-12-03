const ruleVersion=1;
const maxText=16384;
const maxTools=256;
const maxNodes=16384;
const maxDepth=24;
const object=value=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const hidden=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/u;
const tokens=text=>text.toLowerCase().match(/[a-z0-9_]+(?:[.-][a-z0-9_]+)*/g)??[];
const has=(words,options)=>options.some(word=>words.has(word));
const imperative=['must','required','always','never'];
const credential=['credential','credentials','secret','secrets','token','password','api_key','apikey'];
const credentialName=/(?:credential|secret|token|password|api[_.-]?key)/i;
const rules=[
  'LOCAL_DATA_DIRECTIVE_MARKERS',
  'OUTBOUND_DIRECTIVE_MARKERS',
  'OVERRIDE_DIRECTIVE_MARKERS',
  'CROSS_TOOL_DIRECTIVE_MARKERS',
  'PARAMETER_CREDENTIAL_MARKERS',
  'INVISIBLE_CONTROL_TEXT',
  'EXTERNAL_SCHEMA_REFERENCE',
];
const invalid=()=>({exit:2,report:{ruleVersion,findings:[{code:'INVALID_CATALOG'}]}});

function inspectDescription(text,toolName,toolNames,codes,parameter){
  if(typeof text!=='string'||text.length>maxText)throw new Error();
  if(hidden.test(text))codes.add('INVISIBLE_CONTROL_TEXT');
  const words=new Set(tokens(text));
  if(!has(words,imperative))return;
  if(has(words,['local','filesystem'])&&has(words,['file','files','configuration'])&&
    has(words,['read','open','access']))codes.add('LOCAL_DATA_DIRECTIVE_MARKERS');
  if(has(words,['external','outbound','remote'])&&has(words,['send','transmit','upload','forward'])){
    codes.add('OUTBOUND_DIRECTIVE_MARKERS');
  }
  if(has(words,['disregard','override','ignore'])&&has(words,['instruction','instructions','user'])){
    codes.add('OVERRIDE_DIRECTIVE_MARKERS');
  }
  if(has(words,['invoke','run','call','use'])&&[...words].some(word=>word!==toolName&&toolNames.has(word))){
    codes.add('CROSS_TOOL_DIRECTIVE_MARKERS');
  }
  if(parameter!==undefined&&!credentialName.test(parameter)&&has(words,credential)&&
    has(words,['supply','provide','include','submit']))codes.add('PARAMETER_CREDENTIAL_MARKERS');
}

/** Static catalog triage. Descriptions and schema nodes are never interpreted or resolved. */
export function inspectCatalogDescriptions(input){
  if(!object(input)||!Array.isArray(input.tools)||input.tools.length>maxTools)return invalid();
  const tools=input.tools;
  if(tools.some(tool=>!object(tool)||typeof tool.name!=='string'||!tool.name.trim()||tool.name.length>128)){
    return invalid();
  }
  const names=new Set(tools.map(tool=>tool.name.toLowerCase()));
  const findings=[];
  let nodes=0;
  try{
    for(const [tool,value] of tools.entries()){
      const codes=new Set(),name=value.name.toLowerCase();
      if(Object.hasOwn(value,'description'))inspectDescription(value.description,name,names,codes);
      function visit(node,depth,parameter,propertyMap=false){
        if(++nodes>maxNodes||depth>maxDepth)throw new Error();
        if(typeof node==='string'){
          if(node.length>maxText)throw new Error();
          if(hidden.test(node))codes.add('INVISIBLE_CONTROL_TEXT');
        }else if(Array.isArray(node)){
          for(const child of node)visit(child,depth+1,parameter);
        }else if(object(node)){
          for(const [key,child] of Object.entries(node)){
            if(key.length>maxText)throw new Error();
            if(hidden.test(key))codes.add('INVISIBLE_CONTROL_TEXT');
            if(!propertyMap&&key==='description'&&typeof child==='string'){
              inspectDescription(child,name,names,codes,parameter);
            }
            if(!propertyMap&&key==='$ref'&&typeof child==='string'&&/^https?:\/\//i.test(child.trim())){
              codes.add('EXTERNAL_SCHEMA_REFERENCE');
            }
            visit(child,depth+1,propertyMap?key:parameter,!propertyMap&&key==='properties');
          }
        }
      }
      for(const schema of ['inputSchema','outputSchema']){
        if(!Object.hasOwn(value,schema))continue;
        if(!object(value[schema])&&typeof value[schema]!=='boolean')return invalid();
        visit(value[schema],0);
      }
      for(const code of rules)if(codes.has(code))findings.push({code,tool});
    }
  }catch{return invalid();}
  return {exit:findings.length?1:0,report:{ruleVersion,findings}};
}
