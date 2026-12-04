import { namedCharacterReferences } from './named-character-references.js';

export type FindingCode =
  | 'FRONTMATTER_MISSING'
  | 'FRONTMATTER_INVALID'
  | 'NAME_MISSING'
  | 'NAME_INVALID'
  | 'NAME_DIRECTORY_MISMATCH'
  | 'DESCRIPTION_MISSING'
  | 'DESCRIPTION_TOO_LONG'
  | 'COMPATIBILITY_EMPTY'
  | 'COMPATIBILITY_TOO_LONG'
  | 'COMPATIBILITY_INVALID_TYPE'
  | 'UNKNOWN_FRONTMATTER_FIELD'
  | 'SKILL_TOO_LONG'
  | 'INVALID_RELATIVE_LINK'
  | 'BROKEN_RELATIVE_LINK'
  | 'LINK_ESCAPES_DIRECTORY';

export interface Finding {
  code: FindingCode;
  /** Frontmatter field name, for field findings. Never a field value. */
  field?: string;
  /** Skill-relative link target, for link findings. Never file contents. */
  path?: string;
}

export interface SkillInput {
  /** Name of the directory that contains SKILL.md. */
  directoryName: string;
  /** Full text of SKILL.md. */
  skillMarkdown: string;
  /** POSIX-style paths of every file inside the skill directory, relative to it. */
  files: readonly string[];
}

const ALLOWED_FIELDS = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
]);
const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_NAME_LENGTH = 64;
export const MAX_DESCRIPTION_LENGTH = 1024;
export const MAX_COMPATIBILITY_LENGTH = 500;
export const MAX_SKILL_LINES = 500;

interface Frontmatter {
  fields: Map<string, string>;
  invalidScalars: Set<string>;
  bodyStart: number;
  invalid: boolean;
}

const scalarEntry = /^([A-Za-z0-9_-]+):(?:[ \t]+(.*))?$/;

function simpleScalar(raw: string): string | undefined {
  if (raw.startsWith('"') || raw.startsWith("'")) {
    const quote = raw[0]!;
    const end = raw.indexOf(quote, 1);
    if (end < 0 || !/^(?:[ \t]+#.*)?[ \t]*$/.test(raw.slice(end + 1))) return undefined;
    const value = raw.slice(1, end);
    return quote === '"' && value.includes('\\') ? undefined : value;
  }
  const value = raw.replace(/(?:^|[ \t]+)#.*$/, '').trim();
  const nonString = /^(?:null|~|true|false|[+-]?(?:0x[0-9a-f]+|0o[0-7]+|[0-9][0-9_]*(?:[.][0-9_]*)?(?:e[+-]?[0-9]+)?|[.][0-9]+(?:e[+-]?[0-9]+)?|[.](?:inf|nan)))$/i;
  if (/^[|>{\[\]&*!@%]/.test(value) || value.charCodeAt(0) === 96 ||
      /^(?:[-?:](?:[ \t]|$))/.test(value) || nonString.test(value) ||
      /:(?:[ \t]|$)/.test(value)) return undefined;
  return value;
}

function parseFrontmatter(lines: readonly string[]): Frontmatter | undefined {
  if (lines[0]?.trim() !== '---') return undefined;
  const fields = new Map<string, string>();
  const invalidScalars = new Set<string>();
  const metadataKeys = new Set<string>();
  let metadataIndent: number | undefined;
  let inMetadata = false;
  let invalid = false;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^---[ \t]*$/.test(line)) return { fields, invalidScalars, bodyStart: i + 1, invalid };
    if (/^\s*(?:#.*)?$/.test(line)) continue;
    const indent = /^ +/.exec(line)?.[0].length ?? 0;
    const match = scalarEntry.exec(line.slice(indent));
    if (!match) {
      invalid = true;
      inMetadata = false;
      continue;
    }
    const key = match[1]!;
    const raw = (match[2] ?? '').trim();
    const value = simpleScalar(raw);
    if (value === undefined) invalid = true;
    if (indent > 0) {
      if (!inMetadata || (metadataIndent !== undefined && indent !== metadataIndent) ||
          metadataKeys.has(key) || value === '') invalid = true;
      metadataKeys.add(key);
      metadataIndent = indent;
      continue;
    }
    if (fields.has(key)) invalid = true;
    if (value === undefined) invalidScalars.add(key);
    fields.set(key, value ?? '');
    inMetadata = key === 'metadata' && value === '';
  }
  return { fields, invalidScalars, bodyStart: lines.length, invalid: true };
}

function proseOnly(body: string): string {
  const listIndents: number[] = [];
  let fence: {marker:string; length:number; container:number; quoteDepth:number} | undefined;
  const fenceMarker = /^ {0,3}([~]{3,}|[\x60]{3,})(.*)$/;
  let paragraph = false;
  let priorQuoteDepth = 0;
  const prose = body.split('\n').map(original => {
    if (original.trim() === '') {
      if (fence?.quoteDepth) fence = undefined;
      paragraph = false;
      return '';
    }
    // CommonMark counts leading tabs as movement to the next four-column stop.
    let line = original.replace(/^[ \t]+/, indent => {
      let columns = 0;
      for (const ch of indent) columns += ch === '\t' ? 4 - columns % 4 : 1;
      return ' '.repeat(columns);
    });
    let quoteDepth = 0;
    const quoteMarker = /^ {0,3}>[ \t]?/;
    for (let quote = quoteMarker.exec(line); quote && (!fence || quoteDepth < fence.quoteDepth); quote = quoteMarker.exec(line)) {
      quoteDepth++;
      line = line.slice(quote[0].length);
    }
    const quoteBoundary = priorQuoteDepth !== quoteDepth;
    priorQuoteDepth = quoteDepth;
    if (quoteBoundary) { paragraph = false; listIndents.length = 0; }
    if (line.trim() === '') { paragraph = false; return ''; }
    const indentation = /^ */.exec(line)![0].length;
    if (fence) {
      if (quoteDepth === fence.quoteDepth && indentation >= fence.container) {
        const marker = fenceMarker.exec(line.slice(fence.container));
        if (marker && marker[1]?.[0] === fence.marker && marker[1].length >= fence.length &&
            marker[2]?.trim() === '') fence = undefined;
        return '';
      }
      // Leaving a quote or list ends its unclosed fence.
      fence = undefined;
    }
    const priorContainer = listIndents[listIndents.length-1] ?? 0;
    while (listIndents.length && indentation < listIndents[listIndents.length-1]!) listIndents.pop();
    let container = listIndents[listIndents.length-1] ?? 0;
    let content = line.slice(container);
    const item = /^( {0,3})([-+*]|\d{1,9}[.)])( {1,4})(?=\S)/.exec(content);
    if (item) {
      container += item[0].length;
      listIndents.push(container);
      content = line.slice(container);
    }
    const marker = fenceMarker.exec(content);
    if (marker && (marker[1]![0] === '~' || !marker[2]!.includes('\x60'))) {
      paragraph = false;
      fence = { marker: marker[1]![0]!, length: marker[1]!.length, container, quoteDepth };
      return '';
    }
    const boundary = quoteBoundary || item !== null || priorContainer !== container;
    if (boundary) paragraph = false;
    // Indented code cannot interrupt an open paragraph. A heading or thematic
    // break is a separate block and cannot start a prose continuation.
    if (/^ {4}/.test(content) && !paragraph) return '';
    const standalone = /^ {0,3}(?:#{1,6}(?:[ \t]|$)|([-*_])(?: *\1){2,} *$|[-=]+ *$)/.test(content);
    paragraph = !standalone;
    return boundary || standalone ? '\n'+line+(standalone ? '\n' : '') : line;
  }).join('\n');
  return prose;
}

function inlineTargets(body: string): string[] {
  // In a single block, index the next equal-length backtick run for O(1)
  // matching. Consume a span only when its opener is encountered in prose,
  // not when the scanner has already parsed a link destination.
  const runs = [...body.matchAll(/[\x60]+/g)];
  const next = new Map<number, number>();
  const runSize = new Map<number, number>();
  const spanEnd = new Map<number, number>();
  for (let i = runs.length - 1; i >= 0; i--) {
    const run = runs[i]!;
    const size = run[0].length;
    const index = run.index!;
    const end = next.get(size);
    if (end !== undefined) spanEnd.set(index, end + size);
    runSize.set(index, size);
    next.set(size, index);
  }
  const targets: string[] = [];
  // Support inline direct links, including angle destinations and quoted or
  // parenthesized optional titles. Reference-style links are not resolved.
  const title = /[ \t]+(?:"(?:[^"\\\n]|\\[^\n])*"|'(?:[^'\\\n]|\\[^\n])*'|\((?:[^()\\\n]|\\[^\n])*\))[ \t]*\)/y;
  const plainEnd = /[ \t]*\)/y;
  const angle = /<([^<>\r\n]*)>/y;
  let depth = 0;
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (char === '\n' || char === '\r') { depth = 0; continue; }
    if (char === '\\' && i + 1 < body.length && !/[\r\n]/.test(body[i+1]!)) { i++; continue; }
    if (char === '\x60') {
      const end = spanEnd.get(i);
      if (end !== undefined) {
        if (body.slice(i, end).includes('\n')) depth = 0;
        i = end - 1;
      } else {
        i += (runSize.get(i) ?? 1) - 1;
      }
      continue;
    }
    if (char === '[') { depth++; continue; }
    if (char !== ']' || depth === 0) continue;
    depth--;
    if (body[i+1] !== '(') continue;
    let start = i + 2;
    while (body[start] === ' ' || body[start] === '\t') start++;
    let end = start;
    let target: string;
    if (body[start] === '<') {
      angle.lastIndex = start;
      const result = angle.exec(body);
      if (!result) continue;
      target = result[1]!;
      end = angle.lastIndex;
    } else {
      let depth = 0;
      for (; end < body.length; end++) {
        const char = body[end]!;
        if (/[ \t\r\n]/.test(char)) break;
        if (char === '\\' && /[()\[\]\\]/.test(body[end+1] ?? '')) end++;
        else if (char === '(') depth++;
        else if (char === ')') {
          if (depth === 0) break;
          depth--;
        }
      }
      if (depth !== 0) continue;
      target = body.slice(start,end);
    }
    plainEnd.lastIndex = end;
    title.lastIndex = end;
    const finish = plainEnd.exec(body) ?? title.exec(body);
    if (!finish) continue;
    i = finish.index + finish[0].length - 1;
    targets.push(normalizeMarkdownDestination(target));
  }
  return targets;
}

// Decode once, in source order: an escaped ampersand or &amp; must not
// start a second reference. The URL is classified only after this pass.
function normalizeMarkdownDestination(target: string): string {
  const windows1252 = '\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
  return target.replace(
    /\\([\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e])|&(?:#([0-9]{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z][A-Za-z0-9]{1,31}));/g,
    (original, escaped: string | undefined, decimal: string | undefined, hex: string | undefined, name: string | undefined) => {
      if (escaped !== undefined) return escaped;
      if (name !== undefined)
        return Object.hasOwn(namedCharacterReferences, name) ? namedCharacterReferences[name]! : original;
      const value = decimal !== undefined ? Number(decimal) : Number.parseInt(hex!, 16);
      if (value === 0 || value > 0x10ffff || (value >= 0xd800 && value <= 0xdfff)) return '\ufffd';
      if (value >= 0x80 && value <= 0x9f) return windows1252[value - 0x80]!;
      return String.fromCodePoint(value);
    },
  );
}

function linkFindings(body: string, files: ReadonlySet<string>): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();
  for (const raw of proseOnly(body).split(/\n{2,}/).flatMap(inlineTargets)) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(raw)) continue;
    const pathPart = raw.split(/[?#]/,1)[0]!;
    if (pathPart === '') continue;
    let target: string;
    try {
      target = decodeURIComponent(pathPart);
      if (/[\x00-\x1f\x7f]/.test(target)) throw new Error();
    } catch {
      if (!seen.has('invalid-relative')) findings.push({ code: 'INVALID_RELATIVE_LINK' });
      seen.add('invalid-relative');
      continue;
    }
    // Decode before all boundary and segment checks, but do not output an
    // absolute target or resolve any link against the live filesystem.
    if (/^(?:[/\\]|[a-z]:)/i.test(target)) {
      if (!seen.has('absolute-relative')) findings.push({ code: 'LINK_ESCAPES_DIRECTORY' });
      seen.add('absolute-relative');
      continue;
    }
    target = target.replaceAll('\\','/');
    const segments: string[] = [];
    let escapes = false;
    for (const segment of target.replace(/^\.\//, '').split('/')) {
      if (segment === '' || segment === '.') continue;
      if (segment === '..') {
        if (segments.length === 0) escapes = true;
        else segments.pop();
      } else {
        segments.push(segment);
      }
    }
    const resolved = segments.join('/');
    const key = (escapes ? 'escapes:' : 'broken:') + resolved;
    if (seen.has(key)) continue;
    seen.add(key);
    if (escapes) findings.push({ code: 'LINK_ESCAPES_DIRECTORY', path: resolved });
    else if (!files.has(resolved))
      findings.push({ code: 'BROKEN_RELATIVE_LINK', path: resolved });
  }
  return findings;
}

/**
 * Pure offline lint for one Agent Skill folder against the open Agent Skills
 * specification subset documented in the package README. Reports stable codes,
 * field names and skill-relative link targets only; never file contents.
 */
export function lintSkill(input: SkillInput, options: { checkCompatibility?: boolean } = {}): Finding[] {
  const findings: Finding[] = [];
  const lines = input.skillMarkdown.split(/\r?\n/);
  const lineCount = lines.length - (lines.at(-1) === '' ? 1 : 0);
  if (lineCount > MAX_SKILL_LINES) findings.push({ code: 'SKILL_TOO_LONG' });

  const frontmatter = parseFrontmatter(lines);
  if (!frontmatter) {
    findings.push({ code: 'FRONTMATTER_MISSING' });
    return findings;
  }
  if (frontmatter.invalid) findings.push({ code: 'FRONTMATTER_INVALID' });

  for (const key of frontmatter.fields.keys()) {
    if (!ALLOWED_FIELDS.has(key))
      findings.push({ code: 'UNKNOWN_FRONTMATTER_FIELD', field: key });
  }

  const name = frontmatter.fields.get('name');
  if (name === undefined || name === '') {
    findings.push({ code: 'NAME_MISSING' });
  } else {
    if (name.length > MAX_NAME_LENGTH || !NAME_PATTERN.test(name))
      findings.push({ code: 'NAME_INVALID', field: 'name' });
    else if (name !== input.directoryName)
      findings.push({ code: 'NAME_DIRECTORY_MISMATCH', field: 'name' });
  }

  const description = frontmatter.fields.get('description');
  if (description === undefined || description === '') {
    findings.push({ code: 'DESCRIPTION_MISSING' });
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    findings.push({ code: 'DESCRIPTION_TOO_LONG', field: 'description' });
  }

  if (options.checkCompatibility && frontmatter.fields.has('compatibility')) {
    const field = 'compatibility';
    const value = frontmatter.fields.get(field)!;
    if (frontmatter.invalidScalars.has(field)) {
      findings.push({ code: 'COMPATIBILITY_INVALID_TYPE', field });
    } else if (value.trim() === '') {
      findings.push({ code: 'COMPATIBILITY_EMPTY', field });
    } else if ([...value].length > MAX_COMPATIBILITY_LENGTH) {
      findings.push({ code: 'COMPATIBILITY_TOO_LONG', field });
    }
  }

  const body = lines.slice(frontmatter.bodyStart).join('\n');
  findings.push(...linkFindings(body, new Set(input.files)));
  return findings;
}
