export type Finding = { code: string; path: string; message: string };
export const catalogGroups = ['tools', 'resources', 'prompts', 'resourceTemplates'] as const;
export const outputSchemaProfiles = ['legacy', '2026-07-28'] as const;
export type OutputSchemaProfile = typeof outputSchemaProfiles[number];
type ObjectValue = Record<string, unknown>;
const object = (v: unknown): v is ObjectValue => typeof v === 'object' && v !== null && !Array.isArray(v);
export function lintCatalog(value: unknown, profile: OutputSchemaProfile = 'legacy'): Finding[] {
  if (!outputSchemaProfiles.includes(profile)) throw new RangeError('Unsupported output schema profile');

  const findings: Finding[] = [];
  const add = (code: string, path: string, message: string) => findings.push({code,path,message});
  if (!object(value)) return [{code:'ROOT',path:'$',message:'Expected an object containing tools, resources, prompts or resourceTemplates arrays'}];
  if (!catalogGroups.some(group => Object.hasOwn(value, group))) {
    return [{code:'ROOT',path:'$',message:'Expected top-level tools, resources, prompts or resourceTemplates; for a JSON-RPC list response pass the result object'}];
  }
  for (const group of catalogGroups) {
    const items = value[group];
    if (items === undefined) continue;
    if (!Array.isArray(items)) {add('ARRAY',`$.${group}`,'Expected array');continue;}
    const identifiers = new Set<string>();
    const resourceUris = new Set<string>();
    for (let i=0;i<items.length;i++) {
      const path=`$.${group}[${i}]`, item:unknown=items[i];
      if (!object(item)) {add('ITEM',path,'Expected object');continue;}
      if (typeof item.name !== 'string' || !item.name.trim()) add('NAME',`${path}.name`,'Non-empty name required');
      else if (group !== 'resourceTemplates') {
        if (identifiers.has(item.name)) add('DUPLICATE_NAME',`${path}.name`,'Duplicate name within catalog group');
        else identifiers.add(item.name);
      }
      if (group === 'resourceTemplates') {
        if (typeof item.uriTemplate !== 'string' || !item.uriTemplate.trim()) {
          add('URI_TEMPLATE',`${path}.uriTemplate`,'Resource URI template required');
        } else if (identifiers.has(item.uriTemplate)) {
          add('DUPLICATE_URI_TEMPLATE',`${path}.uriTemplate`,'Duplicate URI template within catalog group');
        } else {
          identifiers.add(item.uriTemplate);
        }
      }
      if (group==='tools') {
        if (!object(item.inputSchema) || item.inputSchema.type!=='object') add('INPUT_SCHEMA',`${path}.inputSchema`,'Expected object JSON Schema');
        if (item.outputSchema !== undefined) {
        const schema = item.outputSchema;
        if (profile === 'legacy' && (!object(schema) || schema.type !== 'object')) {
          add('OUTPUT_SCHEMA',`${path}.outputSchema`,'Expected object JSON Schema');
        } else if (profile === '2026-07-28' && !object(schema) && typeof schema !== 'boolean') {
          add('OUTPUT_SCHEMA',`${path}.outputSchema`,'Expected JSON Schema object or boolean');
        }
      }
      }
      if (group === 'resources') {
        if (typeof item.uri !== 'string' || !item.uri.trim()) {
          add('URI',`${path}.uri`,'Resource URI required');
        } else if (resourceUris.has(item.uri)) {
          add('DUPLICATE_URI',`${path}.uri`,'Duplicate URI within static resources');
        } else {
          resourceUris.add(item.uri);
        }
      }
    }
  }
  return findings;
}
