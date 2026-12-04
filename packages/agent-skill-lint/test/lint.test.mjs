import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { lintSkill } from '../dist/index.js';

const cli = fileURLToPath(new URL('../bin/lint-skill.mjs', import.meta.url));
const exampleDir = fileURLToPath(new URL('../examples/example-skill', import.meta.url));

const valid = [
  '---',
  'name: my-skill',
  'description: Does a bounded thing. Use when the user asks for that thing.',
  '---',
  '',
  'See [the reference](reference.md).',
  '',
].join('\n');

const lint = (skillMarkdown, overrides = {}) =>
  lintSkill({
    directoryName: 'my-skill',
    skillMarkdown,
    files: ['SKILL.md', 'reference.md'],
    ...overrides,
  });

test('accepts a valid skill with a resolvable relative link', () => {
  assert.deepEqual(lint(valid), []);
});

test('reports missing frontmatter and stops there', () => {
  assert.deepEqual(lint('# No frontmatter\n'), [{ code: 'FRONTMATTER_MISSING' }]);
});

test('reports unterminated or malformed frontmatter lines', () => {
  const unterminated = '---\nname: my-skill\ndescription: x\n';
  assert.ok(lint(unterminated).some(f => f.code === 'FRONTMATTER_INVALID'));
  const malformed = valid.replace('name: my-skill', 'name my-skill');
  assert.ok(lint(malformed).some(f => f.code === 'FRONTMATTER_INVALID'));
});

test('checks the name rules and the directory match', () => {
  assert.ok(lint(valid.replace('name: my-skill', 'name: My_Skill')).some(f => f.code === 'NAME_INVALID'));
  assert.ok(lint(valid.replace('name: my-skill', `name: ${'a'.repeat(65)}`)).some(f => f.code === 'NAME_INVALID'));
  assert.ok(lint(valid.replace('name: my-skill', 'name: other-skill')).some(f => f.code === 'NAME_DIRECTORY_MISMATCH'));
  assert.ok(lint(valid.replace('name: my-skill\n', '')).some(f => f.code === 'NAME_MISSING'));
});

test('checks description presence and the 1024 character limit', () => {
  assert.ok(lint(valid.replace(/description: .*/, `description: ${'x'.repeat(1024)}`)).every(f => f.code !== 'DESCRIPTION_TOO_LONG'));
  assert.ok(lint(valid.replace(/description: .*/, `description: ${'x'.repeat(1025)}`)).some(f => f.code === 'DESCRIPTION_TOO_LONG'));
  assert.ok(lint(valid.replace(/description: .*\n/, '')).some(f => f.code === 'DESCRIPTION_MISSING'));
});

test('flags unknown top-level frontmatter fields by name only', () => {
  const findings = lint(valid.replace('---\nname:', '---\nauthor: someone\nname:'));
  assert.ok(findings.some(f => f.code === 'UNKNOWN_FRONTMATTER_FIELD' && f.field === 'author'));
  assert.ok(!JSON.stringify(findings).includes('someone'));
});

test('flags skills longer than 500 lines', () => {
  const long = valid + 'line\n'.repeat(500);
  assert.ok(lint(long).some(f => f.code === 'SKILL_TOO_LONG'));
});

test('flags broken and escaping relative links without file contents', () => {
  const body = valid.replace('[the reference](reference.md)', '[gone](missing.md) and [out](../secret.md)');
  const findings = lint(body);
  assert.ok(findings.some(f => f.code === 'BROKEN_RELATIVE_LINK' && f.path === 'missing.md'));
  assert.ok(findings.some(f => f.code === 'LINK_ESCAPES_DIRECTORY'));
});

function withSkillDir(files, callback) {
  const dir = mkdtempSync(join(tmpdir(), 'skill-lint-'));
  const skillDir = join(dir, 'my-skill');
  mkdirSync(skillDir, { recursive: true });
  try {
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(skillDir, name), content);
    }
    callback(skillDir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function expectCli(args, status, report) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  assert.equal(result.status, status);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, JSON.stringify(report) + '\n');
}

test('CLI accepts the bundled example skill', () => {
  expectCli([exampleDir], 0, { findings: [] });
});

test('CLI reports findings for a copied valid skill with a broken link', () => {
  withSkillDir({ 'SKILL.md': valid }, path =>
    expectCli([path], 1, { findings: [{ code: 'BROKEN_RELATIVE_LINK', path: 'reference.md' }] }));
});

test('CLI reports a missing SKILL.md as a finding', () => {
  withSkillDir({ 'reference.md': 'notes' }, path =>
    expectCli([path], 1, { findings: [{ code: 'SKILL_MD_MISSING' }] }));
});

test('CLI rejects a missing argument and a non-directory without paths in the report', () => {
  expectCli([], 2, { code: 'INVALID_INPUT' });
  expectCli([join(tmpdir(), 'does-not-exist-skill-lint')], 2, { code: 'INVALID_INPUT' });
});

test('unsupported YAML values and unsupported nested content are never accepted as scalars',()=>{
  for(const value of ['|\n  long text','>-\n  folded text','{value: text}','[first, second]','&anchor text','*anchor','!tag text',
    'true','123','"mismatched', 'description:\n  nested: value']){
    const text=valid.replace(/description: .*/, 'description: '+value);
    assert.ok(lint(text).some(f=>f.code==='FRONTMATTER_INVALID'),value);
  }
  const metadata=valid.replace('\n---\n','\nmetadata:\n  owner: example\n---\n');
  assert.deepEqual(lint(metadata),[]);
  assert.ok(lint(metadata.replace('owner: example','owner: {nested: value}')).some(f=>f.code==='FRONTMATTER_INVALID'));
});

test('checks titled and angle links but ignores inline, indented and fenced code examples',()=>{
  const ticks=String.fromCharCode(96);
  const body=[
    '[present](reference.md "Reference")',
    "[missing](missing.md 'Other')",
    '[escaping](../notes.md (Title))',
    '[space](<a file.md> "Title")',
    '[parens](file(v1).md "Title")',
    ticks.repeat(2)+'[not-a-link](example-code.md)'+ticks.repeat(2),
    '',
    '    [code](indented.md)',
    ticks.repeat(3)+'md',
    '[code](fenced.md)',
    ticks.repeat(3),
    '~~~~',
    '[code](tilde.md)',
    '~~~~',
    '\\[escaped](fake.md)',
    '',
  ].join('\n');
  assert.deepEqual(lint(valid+body, {files:['SKILL.md','reference.md','a file.md','file(v1).md']}),[
    {code:'BROKEN_RELATIVE_LINK',path:'missing.md'},
    {code:'LINK_ESCAPES_DIRECTORY',path:'notes.md'},
  ]);
});

test('CLI resolves dot directory aliases and counts all visited entries',()=>{
  withSkillDir({'SKILL.md':valid,'reference.md':'local reference'},path=>{
    for(const alias of ['.', 'subdir/..']){
      if(alias.includes('/'))mkdirSync(join(path,'subdir'));
      const result=spawnSync(process.execPath,[cli,alias],{cwd:path,encoding:'utf8',timeout:5000});
      assert.equal(result.status,0,result.stdout+result.stderr);
      assert.deepEqual(JSON.parse(result.stdout),{findings:[]});
    }
    // Two files and one directory already exist. 509 further directories reach 512.
    for(let i=0;i<509;i++)mkdirSync(join(path,'folder-'+i));
    expectCli([path],0,{findings:[]});
    mkdirSync(join(path,'over-limit'));
    expectCli([path],2,{code:'INVALID_INPUT'});
  });
});

test('encoded link destinations use decoded local path components only',()=>{
  const body=[
    '[space](reference%20guide.md#heading)',
    '[Unicode](notes%E6%97%A5.md)',
    '[nested](examples%2Fguide.md "Guide")',
    '[encoded hash](notes%23sample.md?view=one)',
    '[bad encoding](broken%xy.md)',
  ].join('\n');
  assert.deepEqual(lint(valid+body,{files:[
    'SKILL.md','reference.md','reference guide.md','notes日.md','examples/guide.md','notes#sample.md',
  ]}),[{code:'INVALID_RELATIVE_LINK'}]);
});

test('retains indented list continuations but excludes list-relative code',()=>{
  const ticks=String.fromCharCode(96).repeat(3);
  const body=[
    '- Read the synthetic notes:',
    '',
    '    [missing](list-prose.md)',
    '',
    '      [not prose](list-code.md)',
    '',
    '  '+ticks,
    '  [not prose](list-fence.md)',
    '  '+ticks,
    '',
    '  1. Read a nested reference:',
    '',
    '     [nested](nested-prose.md)',
    '',
    'After the list.',
    '',
    '    [not prose](standalone-code.md)',
  ].join('\n');
  assert.deepEqual(lint(valid+body),[
    {code:'BROKEN_RELATIVE_LINK',path:'list-prose.md'},
    {code:'BROKEN_RELATIVE_LINK',path:'nested-prose.md'},
  ]);
});

test('CLI checks encoded local files and a link in list continuation prose',()=>{
  const markdown=valid+'\n- More synthetic references:\n\n    [marked](list-prose.md)\n\n[space](reference%20guide.md)\n';
  withSkillDir({'SKILL.md':markdown,'reference.md':'local','reference guide.md':'local'},path=>
    expectCli([path],1,{findings:[{code:'BROKEN_RELATIVE_LINK',path:'list-prose.md'}]}));
});

test('CLI checks balanced bracket labels and retains physical line boundaries',()=>{
  const header = ['---', 'name: my-skill', 'description: A synthetic skill.', '---'];
  const body = ['[notes[part [one]]](reference.md)', '[notes[part [two]]](missing.md)', ''];
  const lines = [ ...header, ...body, ...Array(500-header.length-body.length).fill('body') ];
  const markdown = lines.join('\r\n')+'\r\n';
  withSkillDir({'SKILL.md':markdown,'reference.md':'local'},path=>{
    const result=spawnSync(process.execPath,[cli,path],{encoding:'utf8',timeout:5000});
    assert.equal(result.status,1);
    const report=JSON.parse(result.stdout);
    assert.deepEqual(report.findings.map(f=>f.code),['BROKEN_RELATIVE_LINK']);
  });
  const input = text => lintSkill({skillMarkdown:text,directoryName:'my-skill',files:['reference.md', 'missing.md']});
  assert.deepEqual(input(lines.join('\n')),[]);
  assert.deepEqual(input(markdown),[]);
  assert.deepEqual(input(markdown+'\r\n').map(f=>f.code),['SKILL_TOO_LONG']);
});


test('keeps indented paragraph continuations but skips isolated indented code',()=>{
  const markdown=valid+[
    'See the references:',
    '    [missing](continuation.md)',
    '\t[outside](../outside.md)',
    '',
    '    [not prose](example-code.md)',
    '',
    '## Separate heading',
    '    [not prose](heading-code.md)',
  ].join('\n');
  assert.deepEqual(lint(markdown),[
    {code:'BROKEN_RELATIVE_LINK',path:'continuation.md'},
    {code:'LINK_ESCAPES_DIRECTORY',path:'outside.md'},
  ]);
});

test('pairs backtick runs only within a block and unescapes punctuation',()=>{
  const tick=String.fromCharCode(96);
  const markdown=valid+[
    'First literal '+tick,
    '',
    '[missing](missing-paragraph.md)',
    '',
    'Second literal '+tick,
    '',
    'Example '+tick+'[not prose](within-span.md)',
    '  '+tick+' [guide](reference\\_guide.md) [plus](<note\\+guide.md>)',
  ].join('\n');
  assert.deepEqual(lint(markdown,{files:['reference.md','reference_guide.md','note+guide.md']}),[
    {code:'BROKEN_RELATIVE_LINK',path:'missing-paragraph.md'},
  ]);
});


test('same-line backticks do not open a fence and hide subsequent links',()=>{
  const ticks=String.fromCharCode(96).repeat(3);
  const markdown=valid+[
    ticks+'example'+ticks,
    '',
    '[reference](ordinary-missing.md)',
    '',
    '~~~info '+ticks,
    '[not prose](example-only.md)',
    '~~~',
  ].join('\n');
  assert.deepEqual(lint(markdown),[
    {code:'BROKEN_RELATIVE_LINK',path:'ordinary-missing.md'},
  ]);
});

test('resolves Markdown character references once before splitting URL components',()=>{
  const markdown=valid+[
    '[space](reference&#32;guide.md)',
    '[hex](reference&#x20;guide.md)',
    '[named](sample&copy;.md)',
    '[named pair](sample&NotEqualTilde;.md)',
    '[query](reference.md&quest;tab=1)',
    '[fragment](reference.md&num;section)',
    '[single decode](reference&amp;copy;.md)',
    '[escaped ampersand](reference\\&copy;.md)',
    '[unknown name](reference&ZZUnknown;.md)',
  ].join('\n');
  assert.deepEqual(lint(markdown,{files:[
    'reference.md','reference guide.md','sample©.md','sample≂̸.md','reference&copy;.md','reference&ZZUnknown;.md',
  ]}),[]);
});


test('validates literal backticks in destinations, but not links inside code spans',()=>{
  const tick=String.fromCharCode(96);
  const markdown=valid+[
    '[present](reference'+tick+'section'+tick+'.md)',
    '[missing](missing'+tick+'section'+tick+'.md)',
    '[angle](<missing'+tick+'space'+tick+' guide.md>)',
    '[label '+tick+'with [inline code]'+tick+'](actual.md)',
    tick+'[example](example-only.md)'+tick,
  ].join('\n');
  assert.deepEqual(lint(markdown,{files:['reference.md','reference'+tick+'section'+tick+'.md']}),[
    {code:'BROKEN_RELATIVE_LINK',path:'missing'+tick+'section'+tick+'.md'},
    {code:'BROKEN_RELATIVE_LINK',path:'missing'+tick+'space'+tick+' guide.md'},
    {code:'BROKEN_RELATIVE_LINK',path:'actual.md'},
  ]);
});

test('ignores quote-fenced examples but still checks ordinary quoted and following prose',()=>{
  const ticks=String.fromCharCode(96).repeat(3);
  const markdown=valid+[
    '> ~~~markdown',
    '> [example](fenced-example.md)',
    '> > [literal quote](literal-quote-example.md)',
    '> ~~~',
    '> [quoted](quoted-missing.md)',
    '',
    '> > '+ticks+'markdown',
    '> > [example](nested-fenced-example.md)',
    '> > '+ticks,
    '> [outer](outer-missing.md)',
    '',
    '> ~~~',
    '> [example](unclosed-example.md)',
    '[outside](outside-missing.md)',
  ].join('\n');
  assert.deepEqual(lint(markdown),[
    {code:'BROKEN_RELATIVE_LINK',path:'quoted-missing.md'},
    {code:'BROKEN_RELATIVE_LINK',path:'outer-missing.md'},
    {code:'BROKEN_RELATIVE_LINK',path:'outside-missing.md'},
  ]);
});

const withCompatibility = value => valid.replace('---\n\nSee', 'compatibility: '+value+'\n---\n\nSee');
const compatibilityLint = skillMarkdown => lintSkill({
  directoryName: 'my-skill', skillMarkdown, files: ['SKILL.md','reference.md'],
}, {checkCompatibility:true});

test('optional compatibility profile accepts omission and Unicode code points at 1 and 500', () => {
  for (const text of [valid,withCompatibility('猫'),withCompatibility('🐾'.repeat(500)),withCompatibility('e\u0301'.repeat(250))]) {
    assert.deepEqual(compatibilityLint(text), []);
  }
  for (const value of ['猫'.repeat(501),'🐾'.repeat(501),'e\u0301'.repeat(250)+'a']) {
    const skill=withCompatibility(value);
    assert.deepEqual(lint(skill), []);
    assert.deepEqual(compatibilityLint(skill), [{code:'COMPATIBILITY_TOO_LONG',field:'compatibility'}]);
  }
});

test('compatibility extension diagnoses blank and non-string values without changing default parser', () => {
  for (const value of ['', '""', '"   "']) {
    assert.deepEqual(lint(withCompatibility(value)), []);
    assert.deepEqual(compatibilityLint(withCompatibility(value)), [{code:'COMPATIBILITY_EMPTY',field:'compatibility'}]);
  }
  for (const value of ['false','12','null','[]']) {
    const text=withCompatibility(value);
    assert.deepEqual(lint(text), [{code:'FRONTMATTER_INVALID'}]);
    assert.deepEqual(compatibilityLint(text), [{code:'FRONTMATTER_INVALID'},{code:'COMPATIBILITY_INVALID_TYPE',field:'compatibility'}]);
  }
  assert.deepEqual(compatibilityLint(withCompatibility('"false"')), []);
});

test('compiled CLI compatibility flag is opt-in and shares existing exit codes', () => {
  withSkillDir({'SKILL.md':withCompatibility(''), 'reference.md':'# sample'}, path => {
    expectCli([path],0,{findings:[]});
    expectCli(['--check-compatibility',path],1,{findings:[{code:'COMPATIBILITY_EMPTY',field:'compatibility'}]});
  });
  expectCli(['--check-compatibility', exampleDir],0,{findings:[]});
  expectCli(['--check-compatibility'],2,{code:'INVALID_INPUT'});
});
