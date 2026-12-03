export type FindingCode =
  | 'FRONTMATTER_MISSING'
  | 'FRONTMATTER_INVALID'
  | 'NAME_MISSING'
  | 'NAME_INVALID'
  | 'NAME_DIRECTORY_MISMATCH'
  | 'DESCRIPTION_MISSING'
  | 'DESCRIPTION_TOO_LONG'
  | 'UNKNOWN_FRONTMATTER_FIELD'
  | 'SKILL_TOO_LONG'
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
export const MAX_SKILL_LINES = 500;

interface Frontmatter {
  fields: Map<string, string>;
  bodyStart: number;
  invalid: boolean;
}

function parseFrontmatter(lines: readonly string[]): Frontmatter | undefined {
  if (lines[0]?.trim() !== '---') return undefined;
  const fields = new Map<string, string>();
  let invalid = false;
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.trim() === '---') {
      end = i;
      break;
    }
    if (line.trim() === '') continue;
    // Indented lines belong to a nested value (for example `metadata:`); the
    // bounded subset parser records the parent key only.
    if (/^\s/.test(line)) continue;
    const match = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(line);
    if (!match) {
      invalid = true;
      continue;
    }
    const key = match[1]!;
    if (fields.has(key)) invalid = true;
    let value = (match[2] ?? '').trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    fields.set(key, value);
  }
  if (end === -1) return { fields, bodyStart: lines.length, invalid: true };
  return { fields, bodyStart: end + 1, invalid };
}

function linkFindings(body: string, files: ReadonlySet<string>): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();
  for (const match of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    const raw = match[1]!;
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue;
    const target = raw.split('#')[0]!.split('?')[0]!;
    if (target === '') continue;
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
export function lintSkill(input: SkillInput): Finding[] {
  const findings: Finding[] = [];
  const lines = input.skillMarkdown.split(/\r?\n/);
  if (lines.length > MAX_SKILL_LINES) findings.push({ code: 'SKILL_TOO_LONG' });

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

  const body = lines.slice(frontmatter.bodyStart).join('\n');
  findings.push(...linkFindings(body, new Set(input.files)));
  return findings;
}
