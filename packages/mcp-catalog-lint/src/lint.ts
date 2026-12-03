import {lintIconMetadata} from './icons.js';

export type Finding = { code: string; path: string; message: string };
export const catalogGroups = ['tools', 'resources', 'prompts', 'resourceTemplates'] as const;
export const outputSchemaProfiles = ['legacy', '2026-07-28'] as const;
export type OutputSchemaProfile = typeof outputSchemaProfiles[number];
type ObjectValue = Record<string, unknown>;
const object = (v: unknown): v is ObjectValue => typeof v === 'object' && v !== null && !Array.isArray(v);
function lintPromptArguments(value: unknown, path: string, add: (code: string, path: string, message: string) => void): void {
  if (!Array.isArray(value)) {
    add('PROMPT_ARGUMENTS_ARRAY',path,'Expected prompt arguments array');
    return;
  }
  const names = new Set<string>();
  for (let i = 0; i < value.length; i++) {
    const argument: unknown = value[i];
    const position = `${path}[${i}]`;
    if (!object(argument)) {
      add('PROMPT_ARGUMENT_ITEM',position,'Expected prompt argument object');
      continue;
    }
    if (typeof argument.name !== 'string' || !argument.name.trim()) {
      add('PROMPT_ARGUMENT_NAME',`${position}.name`,'Non-empty argument name required');
    } else if (names.has(argument.name)) {
      add('DUPLICATE_PROMPT_ARGUMENT_NAME',`${position}.name`,'Duplicate argument name within prompt');
    } else {
      names.add(argument.name);
    }
    if (Object.hasOwn(argument,'description') && typeof argument.description !== 'string') {
      add('PROMPT_ARGUMENT_DESCRIPTION',`${position}.description`,'Expected description string');
    }
    if (Object.hasOwn(argument,'required') && typeof argument.required !== 'boolean') {
      add('PROMPT_ARGUMENT_REQUIRED',`${position}.required`,'Expected required boolean');
    }
  }
}

export type CatalogLintOptions = { portableToolNames?: boolean; checkIcons?: boolean };
// A bounded type/subtype token plus optional token or quoted-string parameters.
const mediaName = '[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]{0,126}';
const token = "[A-Za-z0-9!#$%&'*+.^_\x60|~\\-]+";
const quoted = '"(?:[\\t\\x20-\\x21\\x23-\\x5B\\x5D-\\x7E]|\\\\[\\t\\x20-\\x7E])*"';
const mediaType = new RegExp('^' + mediaName + '/' + mediaName +
  '(?:[ \\t]*;[ \\t]*' + token + '=(?:' + token + '|' + quoted + '))*[ \\t]*(?![\\s\\S])');

export function lintCatalog(
  value: unknown,
  profile: OutputSchemaProfile = 'legacy',
  {portableToolNames = false, checkIcons = false}: CatalogLintOptions = {},
): Finding[] {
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
      if (checkIcons && Object.hasOwn(item,'icons')) lintIconMetadata(item.icons,`${path}.icons`,add);
      if (typeof item.name !== 'string' || !item.name.trim()) add('NAME',`${path}.name`,'Non-empty name required');
      else if (group !== 'resourceTemplates') {
        if (identifiers.has(item.name)) add('DUPLICATE_NAME',`${path}.name`,'Duplicate name within catalog group');
        else identifiers.add(item.name);
      }
      if (group === 'prompts' && Object.hasOwn(item,'arguments')) {
        lintPromptArguments(item.arguments,`${path}.arguments`,add);
      }
      if ((group === 'resources' || group === 'resourceTemplates') && Object.hasOwn(item,'mimeType')) {
        if (typeof item.mimeType !== 'string' || !mediaType.test(item.mimeType)) {
          add('RESOURCE_MIME_TYPE',`${path}.mimeType`,'Expected a media type in type/subtype form');
        }
      }
      if (group === 'resources' && Object.hasOwn(item,'size')) {
        if (typeof item.size !== 'number' || !Number.isSafeInteger(item.size) || item.size < 0) {
          add('RESOURCE_SIZE',`${path}.size`,'Expected a nonnegative safe integer byte size');
        }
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
        if (portableToolNames && typeof item.name === 'string' && item.name.trim()) {
          if (/[^A-Za-z0-9_.-]/.test(item.name)) {
            add('TOOL_NAME_CHARACTERS',`${path}.name`,'Expected ASCII letters, digits, underscores, hyphens, or dots');
          } else if (item.name.length > 128) {
            add('TOOL_NAME_LENGTH',`${path}.name`,'Expected at most 128 ASCII characters');
          }
        }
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
