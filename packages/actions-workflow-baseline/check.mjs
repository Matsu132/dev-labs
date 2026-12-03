const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const has = (value,key) => Object.hasOwn(value,key);
const firstParty = new Set(['actions','github']);
const maxRows = 250;
const actionRef = /^([a-z0-9-]+)\/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)*@([^\s@]+)$/i;
const sha = /^[0-9a-f]{40}$/i;

function targetEvent(on) {
  return on === 'pull_request_target' ||
    (Array.isArray(on) && on.includes('pull_request_target')) ||
    (record(on) && has(on,'pull_request_target'));
}

function explicitHead(value) {
  if (typeof value !== 'string') return false;
  const normalized = value.toLowerCase();
  return /(?:^|[/"'\s])(?:refs\/)?pull\/\d+\/head(?:$|["'\s])/.test(normalized) ||
    /\bgithub\s*\.\s*event\s*\.\s*pull_request\s*\.\s*head\s*\.\s*(?:sha|ref)\b/.test(normalized) ||
    /(?:^|[/"'\s])(?:refs\/)?pull\/\s*\$\{\{[^}]+\}\}\s*\/head(?:$|["'\s])/.test(normalized);
}

export function checkWorkflow(input) {
  const findings = [];
  const add = (code,path) => findings.push({code,path});
  if (!record(input) || !record(input.jobs)) return [{code:'WORKFLOW_SHAPE',path:'/jobs'}];
  const jobs = Object.values(input.jobs);
  if (jobs.length > maxRows) return [{code:'WORKFLOW_LIMIT',path:'/jobs'}];
  function permissions(value,path) {
    if (value === 'write-all') add('TOKEN_WRITE_ALL',path);
    else if (value !== 'read-all' && !record(value)) add('TOKEN_PERMISSIONS_SHAPE',path);
  }
  const workflowPermissions = has(input,'permissions');
  if (workflowPermissions) permissions(input.permissions,'/permissions');
  const privilegedTarget = targetEvent(input.on);
  function inspectUse(value,path,step) {
    if (typeof value !== 'string') return;
    const match = actionRef.exec(value);
    if (match && !firstParty.has(match[1].toLowerCase()) && !sha.test(match[2])) add('ACTION_REF_NOT_PINNED',path + '/uses');
    if (privilegedTarget && /^actions\/checkout@[^\s@]+$/i.test(value) && record(step?.with) && explicitHead(step.with.ref)) {
      add('TARGET_CHECKOUT_PR_HEAD',path + '/with/ref');
    }
  }
  for (const [i,job] of jobs.entries()) {
    const path = '/jobs/' + i;
    if (!record(job)) { add('WORKFLOW_JOB_SHAPE',path); continue; }
    if (has(job,'permissions')) permissions(job.permissions,path + '/permissions');
    else if (!workflowPermissions) add('TOKEN_PERMISSIONS_MISSING',path + '/permissions');
    inspectUse(job.uses,path);
    if (!has(job,'steps')) continue;
    if (!Array.isArray(job.steps)) { add('WORKFLOW_STEPS_SHAPE',path + '/steps'); continue; }
    if (job.steps.length > maxRows) { add('WORKFLOW_LIMIT',path + '/steps'); continue; }
    for (const [j,step] of job.steps.entries()) {
      if (record(step)) inspectUse(step.uses,path + '/steps/' + j,step);
    }
  }
  return findings;
}
