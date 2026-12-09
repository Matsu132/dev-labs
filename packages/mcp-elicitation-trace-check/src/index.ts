export type Finding = {
  code: string;
  line: number;
};

export type Report = {
  findings: Finding[];
  requests: number;
  responses: number;
};

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function idKey(value: unknown): string | undefined {
  if (typeof value === 'string' && value.length > 0) return `s:${value}`;
  if (typeof value === 'number' && Number.isSafeInteger(value)) return `n:${value}`;
  return undefined;
}

function add(findings: Finding[], code: string, line: number): void {
  findings.push({ code, line });
}

function validateForm(schema: unknown, content: unknown, line: number, findings: Finding[]): void {
  if (!isObject(schema) || schema.type !== 'object' || !isObject(schema.properties)) {
    add(findings, 'INVALID_REQUESTED_SCHEMA', line);
    return;
  }
  const topLevelKeys = new Set(['type', 'properties', 'required', 'title', 'description']);
  if (Object.keys(schema).some((key) => !topLevelKeys.has(key))) {
    add(findings, 'UNSUPPORTED_SCHEMA_CONSTRAINT', line);
  }
  const properties = schema.properties;
  const required = schema.required ?? [];
  if (!Array.isArray(required) || required.some((key) => typeof key !== 'string') ||
      required.some((key) => !(key in properties))) {
    add(findings, 'INVALID_REQUESTED_SCHEMA', line);
    return;
  }
  const supportedTypes = new Set(['string', 'number', 'integer', 'boolean']);
  const supportedFieldKeys = new Set([
    'type', 'title', 'description', 'default', 'enum',
    'minimum', 'maximum', 'minLength', 'maxLength'
  ]);
  for (const rule of Object.values(properties)) {
    if (!isObject(rule) || typeof rule.type !== 'string' || !supportedTypes.has(rule.type)) {
      add(findings, 'UNSUPPORTED_FIELD_SCHEMA', line);
      return;
    }
    if (Object.keys(rule).some((key) => !supportedFieldKeys.has(key))) {
      add(findings, 'UNSUPPORTED_SCHEMA_CONSTRAINT', line);
    }
    for (const key of ['minimum', 'maximum', 'minLength', 'maxLength']) {
      if (rule[key] !== undefined && (typeof rule[key] !== 'number' || !Number.isFinite(rule[key]))) {
        add(findings, 'INVALID_REQUESTED_SCHEMA', line);
        return;
      }
    }
    if (Array.isArray(rule.enum) && rule.enum.length === 0) {
      add(findings, 'INVALID_REQUESTED_SCHEMA', line);
      return;
    }
    if (rule.enum !== undefined && !Array.isArray(rule.enum)) {
      add(findings, 'INVALID_REQUESTED_SCHEMA', line);
      return;
    }
    if (typeof rule.minimum === 'number' && typeof rule.maximum === 'number' && rule.minimum > rule.maximum) {
      add(findings, 'INVALID_REQUESTED_SCHEMA', line);
      return;
    }
    if (typeof rule.minLength === 'number' && typeof rule.maxLength === 'number' && rule.minLength > rule.maxLength) {
      add(findings, 'INVALID_REQUESTED_SCHEMA', line);
      return;
    }
  }
  if (!isObject(content)) {
    add(findings, 'ACCEPT_CONTENT_NOT_OBJECT', line);
    return;
  }
  for (const key of required) {
    if (!(key in content)) add(findings, 'REQUIRED_FIELD_MISSING', line);
  }
  for (const [name, value] of Object.entries(content)) {
    const rule = properties[name];
    if (!isObject(rule)) {
      add(findings, 'FIELD_NOT_REQUESTED', line);
      continue;
    }
    const type = rule.type;
    const validType =
      (type === 'string' && typeof value === 'string') ||
      (type === 'boolean' && typeof value === 'boolean') ||
      (type === 'number' && typeof value === 'number' && Number.isFinite(value)) ||
      (type === 'integer' && typeof value === 'number' && Number.isSafeInteger(value));
    if (!validType) {
      add(findings, 'FIELD_TYPE_MISMATCH', line);
      continue;
    }
    if (typeof value === 'number') {
      if (typeof rule.minimum === 'number' && value < rule.minimum) add(findings, 'FIELD_BELOW_MINIMUM', line);
      if (typeof rule.maximum === 'number' && value > rule.maximum) add(findings, 'FIELD_ABOVE_MAXIMUM', line);
    }
    if (typeof value === 'string') {
      const length = [...value].length;
      if (typeof rule.minLength === 'number' && length < rule.minLength) add(findings, 'FIELD_TOO_SHORT', line);
      if (typeof rule.maxLength === 'number' && length > rule.maxLength) add(findings, 'FIELD_TOO_LONG', line);
    }
    if (Array.isArray(rule.enum) && !rule.enum.some((candidate) => candidate === value)) {
      add(findings, 'FIELD_NOT_IN_ENUM', line);
    }
  }
}

export function checkTrace(input: string): Report {
  const findings: Finding[] = [];
  const pending = new Map<string, { mode: 'form' | 'url'; schema?: unknown; elicitationId?: string }>();
  const completed = new Set<string>();
  const responded = new Set<string>();
  const seenElicitationIds = new Set<string>();
  let requests = 0;
  let responses = 0;

  const rows = input.split(/\r?\n/);
  rows.forEach((raw, index) => {
    if (raw.trim() === '') return;
    const line = index + 1;
    let event: unknown;
    try {
      event = JSON.parse(raw) as unknown;
    } catch {
      add(findings, 'INVALID_JSON', line);
      return;
    }
    if (!isObject(event) || typeof event.kind !== 'string') {
      add(findings, 'INVALID_EVENT', line);
      return;
    }

    if (event.kind === 'request') {
      const key = idKey(event.id);
      if (!key || (event.mode !== 'form' && event.mode !== 'url')) {
        add(findings, 'INVALID_REQUEST', line);
        return;
      }
      if (pending.has(key)) {
        add(findings, 'DUPLICATE_IN_FLIGHT_ID', line);
        return;
      }
      if (event.mode === 'form' && !isObject(event.requestedSchema)) {
        add(findings, 'INVALID_REQUESTED_SCHEMA', line);
        return;
      }
      let elicitationId: string | undefined;
      if (event.mode === 'url') {
        if (typeof event.elicitationId !== 'string' || event.elicitationId.length === 0) {
          add(findings, 'MISSING_ELICITATION_ID', line);
          return;
        }
        elicitationId = event.elicitationId;
        if (seenElicitationIds.has(elicitationId)) add(findings, 'DUPLICATE_ELICITATION_ID', line);
        seenElicitationIds.add(elicitationId);
      }
      pending.set(key, {
        mode: event.mode,
        ...(event.mode === 'form' ? { schema: event.requestedSchema } : {}),
        ...(elicitationId ? { elicitationId } : {})
      });
      requests++;
      return;
    }

    if (event.kind === 'completion') {
      if (typeof event.elicitationId !== 'string' || !seenElicitationIds.has(event.elicitationId)) {
        add(findings, 'ORPHAN_COMPLETION', line);
      } else if (completed.has(event.elicitationId)) {
        add(findings, 'DUPLICATE_COMPLETION', line);
      } else if (responded.has(event.elicitationId)) {
        add(findings, 'COMPLETION_AFTER_RESPONSE', line);
      } else {
        completed.add(event.elicitationId);
      }
      return;
    }

    if (event.kind === 'response') {
      const key = idKey(event.id);
      const request = key ? pending.get(key) : undefined;
      if (!request || !key) {
        add(findings, 'ORPHAN_RESPONSE', line);
        return;
      }
      pending.delete(key);
      responses++;
      if (!['accept', 'decline', 'cancel'].includes(String(event.action))) {
        add(findings, 'INVALID_ACTION', line);
        return;
      }
      if (event.action !== 'accept') {
        if (event.content !== undefined) add(findings, 'CONTENT_ON_NON_ACCEPT', line);
        return;
      }
      if (request.mode === 'form') {
        validateForm(request.schema, event.content, line, findings);
      } else if (request.elicitationId) {
        responded.add(request.elicitationId);
        if (!completed.has(request.elicitationId)) add(findings, 'URL_ACCEPTED_BEFORE_COMPLETION', line);
      }
      return;
    }

    add(findings, 'UNKNOWN_EVENT_KIND', line);
  });

  for (const _key of pending.keys()) {
    add(findings, 'UNANSWERED_REQUEST', rows.length);
  }
  return { findings, requests, responses };
}
