import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const amd = {os:'linux',architecture:'amd64'};
const arm = {os:'linux',architecture:'arm64',variant:'v8'};
const unknown = {os:'unknown',architecture:'unknown'};
const image = 'application/vnd.oci.image.manifest.v1+json';
const index = 'application/vnd.oci.image.index.v1+json';
const descriptor = (platform, more = {}) => ({mediaType:image,size:123,digest:'sha256:'+ '1'.repeat(64), ...platform && {platform}, ...more});

function run(t, manifests, claims, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'oci-platform-test-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const a = join(dir, 'index.json'), b = join(dir, 'claims.json');
  writeFileSync(a, JSON.stringify({schemaVersion:2,mediaType:index,manifests,...extra}));
  writeFileSync(b, JSON.stringify(claims));
  const r = spawnSync(process.execPath, [cli,a,b], {encoding:'utf8'});
  assert.equal(r.stderr,'');
  return {status:r.status,...JSON.parse(r.stdout)};
}
test('matches literal tuples independent of ordering, excludes only marked unknown attestations', t => {
  const a = descriptor(unknown,{annotations:{'vnd.docker.reference.type':'attestation-manifest'}});
  const b = descriptor(unknown,{artifactType:'application/vnd.docker.attestation.manifest.v1+json'});
  assert.deepEqual(run(t,[descriptor(arm),a,b,descriptor(amd)],[amd,arm]),{status:0,attestationsSkipped:2,findings:[]});
});
test('reports missing, unclaimed and duplicated tuples; explicit variant is not optional wildcard', t => {
  assert.deepEqual(run(t,[descriptor(amd),descriptor(amd),descriptor({os:'linux',architecture:'arm64'})],[amd,arm,arm]),{status:1,attestationsSkipped:0,findings:[
    {code:'DUPLICATE_PLATFORM_CLAIM',claimIndex:2,firstClaimIndex:1},
    {code:'DUPLICATE_INDEX_PLATFORM',descriptorIndex:1,firstDescriptorIndex:0},
    {code:'UNCLAIMED_INDEX_PLATFORM',descriptorIndex:2},
    {code:'MISSING_CLAIMED_PLATFORM',claimIndex:1}
  ]});
});
test('unexamined or contradictory descriptors leave claims unconfirmed', t => {
  assert.deepEqual(run(t,[descriptor(unknown),descriptor(undefined,{mediaType:index}),descriptor(arm,{annotations:{'vnd.docker.reference.type':'attestation-manifest'}}),descriptor(amd,{mediaType:'application/x-demo'}),descriptor(arm,{artifactType:'application/x-demo'})],[amd]),{status:1,attestationsSkipped:0,findings:[
    {code:'PLATFORM_UNKNOWN',descriptorIndex:0},{code:'NESTED_INDEX_UNCHECKED',descriptorIndex:1},
    {code:'CONFLICTING_ATTESTATION_PLATFORM',descriptorIndex:2},{code:'UNKNOWN_DESCRIPTOR_MEDIA_TYPE',descriptorIndex:3},
    {code:'UNRECOGNIZED_ARTIFACT_DESCRIPTOR',descriptorIndex:4},{code:'PLATFORM_CLAIM_UNCONFIRMED',claimIndex:0}
  ]});
});
test('allows Docker schema-2 list and manifest types', t => {
  assert.deepEqual(run(t,[descriptor(amd,{mediaType:'application/vnd.docker.distribution.manifest.v2+json'})],[amd],{mediaType:'application/vnd.docker.distribution.manifest.list.v2+json'}),{status:0,attestationsSkipped:0,findings:[]});
});
test('rejects malformed descriptors and claims and bounds the collection', t => {
  assert.deepEqual(run(t,[{mediaType:image, platform:amd}],[]),{status:2,code:'INVALID_DESCRIPTOR',descriptorIndex:0});
  assert.deepEqual(run(t,[descriptor(amd)],[{...amd,variant:null}]),{status:2,code:'INVALID_PLATFORM_CLAIM',claimIndex:0});
  assert.deepEqual(run(t,Array(513).fill(descriptor(amd)),[]),{status:2,code:'INVALID_SHAPE'});
  assert.deepEqual(run(t,[],[],{padding:'x'.repeat(262144)}),{status:2,code:'INVALID_INPUT'});
});
