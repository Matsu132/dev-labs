const object = v => typeof v === 'object' && v !== null && !Array.isArray(v);
const nonempty = v => typeof v === 'string' && v.trim() !== '';
const has = (o,k) => Object.hasOwn(o,k);
const rpc = v => object(v) && v.jsonrpc === '2.0';
const id = v => typeof v === 'string' || Number.isFinite(v);
const legacy = new Set(['2024-11-05','2025-03-26','2025-06-18','2025-11-25']);
const modern = '2026-07-28';
const maxMessages = 500;
const client = 'client-to-server', server = 'server-to-client';
const rules = new Map([
  ['tools/list',[client,'tools']], ['tools/call',[client,'tools']],
  ['notifications/tools/list_changed',[server,'tools','listChanged']],
  ['resources/list',[client,'resources']], ['resources/templates/list',[client,'resources']],
  ['resources/read',[client,'resources']], ['resources/subscribe',[client,'resources','subscribe']],
  ['resources/unsubscribe',[client,'resources','subscribe']],
  ['notifications/resources/updated',[server,'resources','subscribe']],
  ['notifications/resources/list_changed',[server,'resources','listChanged']],
  ['prompts/list',[client,'prompts']], ['prompts/get',[client,'prompts']],
  ['notifications/prompts/list_changed',[server,'prompts','listChanged']],
  ['logging/setLevel',[client,'logging']], ['notifications/message',[server,'logging']],
  ['sampling/createMessage',[server,'sampling']], ['elicitation/create',[server,'elicitation']],
]);

export function checkHandshake(fixture) {
  const findings=[];
  const add=(code,path)=>findings.push({code,path});
  if (!object(fixture)) return [{code:'FIXTURE_OBJECT',path:'/'}];
  if (fixture.mode === 'stateless') return [{code:'LIFECYCLE_UNSUPPORTED',path:'/mode'}];
  if (has(fixture,'mode') && fixture.mode !== 'legacy') return [{code:'LIFECYCLE_MODE',path:'/mode'}];

  const request=fixture.initializeRequest, response=fixture.initializeResponse;
  const params=object(request?.params)?request.params:{};
  const result=object(response?.result)?response.result:{};
  if (!rpc(request) || request.method !== 'initialize' || !id(request.id)) add('INITIALIZE_REQUEST','/initializeRequest');
  if (!rpc(response) || !id(response.id) || response.id !== request?.id || !object(response.result) || has(response,'error') || has(response,'method')) add('INITIALIZE_RESPONSE','/initializeResponse');

  if (!nonempty(params.protocolVersion)) add('OFFERED_VERSION_MISSING','/initializeRequest/params/protocolVersion');
  if (result.protocolVersion === modern) add('LIFECYCLE_UNSUPPORTED','/initializeResponse/result/protocolVersion');
  else if (!legacy.has(result.protocolVersion)) add('NEGOTIATED_VERSION_UNKNOWN','/initializeResponse/result/protocolVersion');
  function implementation(info,path) {
    if (!nonempty(info?.name)) add('IMPLEMENTATION_NAME',path + '/name');
    if (!nonempty(info?.version)) add('IMPLEMENTATION_VERSION',path + '/version');
  }
  implementation(params.clientInfo,'/initializeRequest/params/clientInfo');
  implementation(result.serverInfo,'/initializeResponse/result/serverInfo');
  if (!object(params.capabilities)) add('CAPABILITIES_OBJECT','/initializeRequest/params/capabilities');
  if (!object(result.capabilities)) add('CAPABILITIES_OBJECT','/initializeResponse/result/capabilities');

  if (has(fixture,'clientSupportedVersions')) {
    const versions=fixture.clientSupportedVersions;
    if (!Array.isArray(versions) || versions.length === 0 || versions.length > 20 || !versions.every(nonempty)) add('SUPPORTED_VERSIONS_SHAPE','/clientSupportedVersions');
    else {
      if (nonempty(params.protocolVersion) && !versions.includes(params.protocolVersion)) add('OFFERED_VERSION_UNSUPPORTED','/initializeRequest/params/protocolVersion');
      if (legacy.has(result.protocolVersion) && !versions.includes(result.protocolVersion)) add('NEGOTIATED_VERSION_UNSUPPORTED','/initializeResponse/result/protocolVersion');
    }
  }
  if (result.protocolVersion === modern || !has(fixture,'followUp')) return findings;
  if (!Array.isArray(fixture.followUp) || fixture.followUp.length > maxMessages) {
    add('FOLLOW_UP_ARRAY','/followUp');
    return findings;
  }
  let initialized=false;
  for (const [i,item] of fixture.followUp.entries()) {
    const path='/followUp/'+i;
    const direction=item?.direction,message=item?.message;
    if (!object(item) || (direction !== client && direction !== server) || !rpc(message)) {
      add('FOLLOW_UP_MESSAGE',path); continue;
    }
    if (!has(message,'method')) continue; // Follow-up responses are not requests or notifications.
    const method=message.method;
    if (!nonempty(method)) {add('FOLLOW_UP_METHOD',path+'/message/method');continue;}
    if (method === 'notifications/initialized') {
      if (direction !== client || has(message,'id')) add('INITIALIZED_NOTIFICATION_INVALID',path+'/message/method');
      else if (initialized) add('INITIALIZED_NOTIFICATION_DUPLICATE',path+'/message/method');
      else initialized=true;
      continue;
    }
    if (!initialized && has(message,'id') && method !== 'ping') add('REQUEST_BEFORE_INITIALIZED',path+'/message/method');
    const rule=rules.get(method);
    if (!rule) continue;
    const [expected,capability,flag]=rule;
    if (direction !== expected) {add('FEATURE_DIRECTION',path+'/direction');continue;}
    if (capability === 'elicitation' && ['2024-11-05','2025-03-26'].includes(result.protocolVersion)) {
      add('FEATURE_UNAVAILABLE_IN_VERSION',path+'/message/method');continue;
    }
    const capabilities=capability==='sampling'||capability==='elicitation'?params.capabilities:result.capabilities;
    const declaration=capabilities?.[capability];
    if (!object(declaration) || (flag && declaration[flag] !== true)) add('FEATURE_NOT_DECLARED',path+'/message/method');
  }
  if (!initialized) add('INITIALIZED_NOTIFICATION_MISSING','/followUp');
  return findings;
}
