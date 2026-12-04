const INDEX = 'application/vnd.oci.image.index.v1+json';
const DOCKER_INDEX = 'application/vnd.docker.distribution.manifest.list.v2+json';
const IMAGE = 'application/vnd.oci.image.manifest.v1+json';
const DOCKER_IMAGE = 'application/vnd.docker.distribution.manifest.v2+json';
const ATTESTATION = 'application/vnd.docker.attestation.manifest.v1+json';
const limit = 512;
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const token = x => typeof x === 'string' && /^[a-z0-9][a-z0-9._-]{0,63}$/.test(x);
const digest = x => typeof x === 'string' && /^[a-zA-Z0-9._+-]+:[a-zA-Z0-9=_-]+$/.test(x) && x.length <= 256;

function tuple(x) {
  if (!record(x) || !token(x.os) || !token(x.architecture) || x.os === 'unknown' || x.architecture === 'unknown') return;
  if (Object.hasOwn(x, 'variant') && !token(x.variant)) return;
  return [x.os, x.architecture, x.variant ?? ''].join('/');
}

function typeOf(row) {
  if (!record(row) || typeof row.mediaType !== 'string' || row.mediaType.length > 256
    || !Number.isSafeInteger(row.size) || row.size < 0 || !digest(row.digest)) return 'INVALID_DESCRIPTOR';
  if (row.mediaType === INDEX || row.mediaType === DOCKER_INDEX) return 'NESTED_INDEX_UNCHECKED';
  if (row.mediaType !== IMAGE && row.mediaType !== DOCKER_IMAGE) return 'UNKNOWN_DESCRIPTOR_MEDIA_TYPE';
  const refType = record(row.annotations) ? row.annotations['vnd.docker.reference.type'] : undefined;
  const markedAttestation = row.artifactType === ATTESTATION || refType === 'attestation-manifest';
  if (markedAttestation) {
    return row.platform?.os === 'unknown' && row.platform?.architecture === 'unknown'
      ? 'attestation' : 'CONFLICTING_ATTESTATION_PLATFORM';
  }
  if (Object.hasOwn(row, 'artifactType')) return 'UNRECOGNIZED_ARTIFACT_DESCRIPTOR';
  return tuple(row.platform) ? 'image' : 'PLATFORM_UNKNOWN';
}

export function checkPlatformClaims(index, claims) {
  if (!record(index) || index.schemaVersion !== 2
    || (index.mediaType !== undefined && index.mediaType !== INDEX && index.mediaType !== DOCKER_INDEX)
    || !Array.isArray(index.manifests) || index.manifests.length > limit
    || !Array.isArray(claims) || claims.length > limit) return {code: 'INVALID_SHAPE'};

  const claimed = new Map(), listed = new Map(), findings = [];
  for (const [claimIndex, row] of claims.entries()) {
    const key = tuple(row);
    if (!key || Object.keys(row).some(k => !['os', 'architecture', 'variant'].includes(k))) return {code: 'INVALID_PLATFORM_CLAIM', claimIndex};
    if (claimed.has(key)) findings.push({code: 'DUPLICATE_PLATFORM_CLAIM', claimIndex, firstClaimIndex: claimed.get(key)});
    else claimed.set(key, claimIndex);
  }

  let uncertain = false;
  let attestationsSkipped = 0;
  for (const [descriptorIndex, row] of index.manifests.entries()) {
    const kind = typeOf(row);
    if (kind === 'INVALID_DESCRIPTOR') return {code: kind, descriptorIndex};
    if (kind === 'attestation') {
      attestationsSkipped++;
      continue;
    }
    if (kind !== 'image') {
      uncertain = true;
      findings.push({code: kind, descriptorIndex});
      continue;
    }
    const key = tuple(row.platform);
    if (listed.has(key)) findings.push({code: 'DUPLICATE_INDEX_PLATFORM', descriptorIndex, firstDescriptorIndex: listed.get(key)});
    else listed.set(key, descriptorIndex);
  }
  for (const [key, descriptorIndex] of listed) {
    if (!claimed.has(key)) findings.push({code: 'UNCLAIMED_INDEX_PLATFORM', descriptorIndex});
  }
  for (const [key, claimIndex] of claimed) {
    if (!listed.has(key)) findings.push({code: uncertain ? 'PLATFORM_CLAIM_UNCONFIRMED' : 'MISSING_CLAIMED_PLATFORM', claimIndex});
  }
  return {attestationsSkipped, findings};
}
