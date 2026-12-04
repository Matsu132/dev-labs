import { Ajv } from 'ajv';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { isDeepStrictEqual } from 'node:util';
export type Finding = { severity: 'error' | 'warning'; code: string; path?: string };
export type Outcome = 'success' | 'tool-error';
export type CheckOptions = { checkContentBlockShapes?: boolean; checkResourceBlockShapes?: boolean };
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const draft07 = 'http://json-schema.org/draft-07/schema';
const draft07Identifiers = new Set([draft07, draft07+'#', 'https://json-schema.org/draft-07/schema', 'https://json-schema.org/draft-07/schema#']);
function compileSchema(schema: unknown) {
  if (!record(schema) && typeof schema !== 'boolean') throw new Error('Invalid schema');
  const options = {allErrors:true,strict:true};
  // Ajv's built-in draft-07 meta-schema uses the HTTP identifier.
  // Normalize only recognized aliases, not arbitrary refs or identifiers.
  const validate = record(schema) && Object.hasOwn(schema,'$schema') &&
    typeof schema.$schema === 'string' && draft07Identifiers.has(schema.$schema)
    ? new Ajv(options).compile({...schema,$schema:draft07+'#'})
    : new Ajv2020(options).compile(schema);
  if ('$async' in validate && validate.$async === true) throw new Error('Async schemas are not supported');
  return validate;
}

export function checkResult(schema: unknown, result: unknown, expectedOutcome?: Outcome, options: CheckOptions = {}): Finding[] {
  return checkResultWithSchema(schema === undefined ? undefined : () => compileSchema(schema),result,expectedOutcome,options);
}

export function checkCatalogResult(catalog: unknown, toolName: string, result: unknown, expectedOutcome?: Outcome, options: CheckOptions = {}): Finding[] {
  return prepareCatalogCheck(catalog,toolName,expectedOutcome,options)(result);
}

/** Select and compile one catalog schema for one or more saved results. */
export function prepareCatalogCheck(catalog: unknown, toolName: string, expectedOutcome?: Outcome, options: CheckOptions = {}): (result:unknown)=>Finding[] {
  if (!record(catalog) || !Array.isArray(catalog.tools) || !toolName) throw new Error('Invalid catalog');
  const tools: unknown[] = catalog.tools;
  let schema: Record<string,unknown> | undefined;
  for (const tool of tools) {
    if (!record(tool) || !Object.hasOwn(tool,'name') || typeof tool.name !== 'string' || !tool.name) throw new Error('Invalid catalog tool');
    if (tool.name !== toolName) continue;
    if (schema !== undefined || !Object.hasOwn(tool,'outputSchema') || !record(tool.outputSchema)) throw new Error('Invalid catalog selection');
    schema=tool.outputSchema;
  }
  if (schema === undefined) throw new Error('Unmatched catalog selection');
  // Validate the advertised contract up front, even when this result is a tool error.
  const validate=compileSchema(schema);
  return result=>checkResultWithSchema(() => validate,result,expectedOutcome,options).map(({severity,code})=>({severity,code}));
}

function checkResultWithSchema(schema: (()=>ReturnType<typeof compileSchema>) | undefined, result: unknown, expectedOutcome?: Outcome, options: CheckOptions = {}): Finding[] {
  const findings: Finding[] = [];
  if (!record(result) || !Array.isArray(result.content) || (result.isError !== undefined && typeof result.isError !== 'boolean')) return [{severity:'error',code:'INVALID_RESULT'}];
  if (result.content.some((b: unknown) => !record(b) || typeof b.type !== 'string' || (b.type === 'text' && typeof b.text !== 'string'))) findings.push({severity:'error',code:'INVALID_CONTENT'});
  if (expectedOutcome !== undefined && findings.length === 0 &&
      expectedOutcome !== (result.isError === true ? 'tool-error' : 'success')) {
    findings.push({severity:'error',code:'UNEXPECTED_OUTCOME',path:'/isError'});
  }
  if (options.checkContentBlockShapes) {
    const malformedTypes = new Set<'image' | 'audio'>();
    for (const block of result.content as unknown[]) {
      if (!record(block) || (block.type!=='image' && block.type!=='audio')) continue;
      if (!Object.hasOwn(block,'data') || typeof block.data!=='string' ||
          !Object.hasOwn(block,'mimeType') || typeof block.mimeType!=='string') malformedTypes.add(block.type);
    }
    if (malformedTypes.has('image')) findings.push({severity:'error',code:'INVALID_IMAGE_CONTENT'});
    if (malformedTypes.has('audio')) findings.push({severity:'error',code:'INVALID_AUDIO_CONTENT'});
  }
  if (options.checkResourceBlockShapes) {
    const nonempty = (v:unknown): v is string => typeof v === 'string' && v.length > 0;
    const hasMimeShape = (v:Record<string,unknown>): boolean =>
      !Object.hasOwn(v,'mimeType') || typeof v.mimeType === 'string';
    let invalidLink=false;
    let invalidEmbedded=false;
    for (const block of result.content as unknown[]) {
      if (!record(block)) continue;
      if (block.type==='resource_link') {
        if (!nonempty(block.uri)||!nonempty(block.name)||!hasMimeShape(block)) invalidLink=true;
      } else if (block.type==='resource') {
        const resource=block.resource;
        if (!record(resource)||!nonempty(resource.uri)||!hasMimeShape(resource)||
            !((typeof resource.text==='string'&&!Object.hasOwn(resource,'blob'))||
              (typeof resource.blob==='string'&&!Object.hasOwn(resource,'text')))) invalidEmbedded=true;
      }
    }
    if (invalidLink) findings.push({severity:'error',code:'INVALID_RESOURCE_LINK_CONTENT'});
    if (invalidEmbedded) findings.push({severity:'error',code:'INVALID_EMBEDDED_RESOURCE_CONTENT'});
  }
  if (result.isError === true) return findings;
  const present = Object.hasOwn(result,'structuredContent');
  if (schema !== undefined) {
    if (!present) findings.push({severity:'error',code:'MISSING_STRUCTURED_CONTENT'});
    try {
      const validate = schema();
      if (present && !validate(result.structuredContent)) for (const e of validate.errors ?? []) findings.push({severity:'error',code:'SCHEMA_'+e.keyword,path:e.instancePath});
    } catch { findings.push({severity:'error',code:'INVALID_OR_UNSUPPORTED_SCHEMA'}); }
  }
  if (present && !result.content.some((b: unknown) => {
    if (!record(b) || b.type !== 'text' || typeof b.text !== 'string') return false;
    try { return isDeepStrictEqual(JSON.parse(b.text),result.structuredContent); } catch { return false; }
  })) findings.push({severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'});
  return findings;
}
