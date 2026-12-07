export type Direction = 'client->server' | 'server->client';
export type Severity = 'error' | 'warning';
export interface Finding { index: number; severity: Severity; code: string; message: string }
interface TraceRecord { direction: Direction; message: Record<string, unknown> }
interface Pending { method: string; index: number }
const directions: Direction[] = ['client->server', 'server->client'];
const isDirection = (value: unknown): value is Direction =>
  value === 'client->server' || value === 'server->client';
const opposite = (direction: Direction): Direction => direction === directions[0] ? directions[1] : directions[0];
const validId = (id: unknown): id is string | number =>
  typeof id === 'string' || (typeof id === 'number' && Number.isSafeInteger(id));
const idKey = (id: string | number): string => `${typeof id}:${String(id)}`;
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function analyzeTrace(input: unknown[]): Finding[] {
  const findings: Finding[] = [];
  const pending = new Map<string, Pending>();
  const completed = new Set<string>();

  const add = (index: number, severity: Severity, code: string, message: string) =>
    findings.push({ index, severity, code, message });

  input.forEach((entry, index) => {
    if (!isObject(entry) || !isDirection(entry.direction) || !isObject(entry.message)) {
      add(index, 'error', 'INVALID_RECORD', 'Expected direction and a JSON-RPC message object.');
      return;
    }
    const record = entry as unknown as TraceRecord;
    const message = record.message;
    if (message.jsonrpc !== '2.0') {
      add(index, 'error', 'INVALID_JSONRPC_VERSION', 'jsonrpc must be "2.0".');
      return;
    }
    const hasId = Object.hasOwn(message, 'id');
    if (hasId && !validId(message.id)) {
      add(index, 'error', 'INVALID_REQUEST_ID', 'Request and response IDs must be strings or safe integers, not null.');
      return;
    }
    const hasMethod = typeof message.method === 'string';
    if (hasMethod) {
      if (hasId) {
        const key = `${record.direction}:${idKey(message.id as string | number)}`;
        if (pending.has(key)) {
          add(index, 'error', 'DUPLICATE_IN_FLIGHT_ID', 'A sender reused an ID before its earlier request received a response.');
          return;
        }
        pending.set(key, { method: message.method as string, index });
        return;
      }
      if (message.method === 'notifications/cancelled') {
        const params = isObject(message.params) ? message.params : {};
        const requestId = params.requestId;
        if (!validId(requestId)) {
          add(index, 'error', 'INVALID_CANCEL_REQUEST_ID', 'Cancellation must reference a string or safe-integer requestId.');
          return;
        }
        const key = `${record.direction}:${idKey(requestId)}`;
        const target = pending.get(key);
        if (!target) {
          add(index, 'warning', 'CANCEL_TARGET_NOT_IN_FLIGHT', 'Cancellation does not reference a currently outstanding request in this trace.');
        } else if (target.method === 'initialize') {
          add(index, 'error', 'INITIALIZE_CANCELLED', 'The initialize handshake must not be cancelled.');
        }
      }
      return;
    }
    const hasResult = Object.hasOwn(message, 'result');
    const hasError = Object.hasOwn(message, 'error');
    if (!hasId || hasResult === hasError) {
      add(index, 'error', 'INVALID_RESPONSE_SHAPE', 'A response must have an ID and exactly one of result or error.');
      return;
    }
    if (hasError && (!isObject(message.error) || typeof message.error.code !== 'number' || typeof message.error.message !== 'string')) {
      add(index, 'error', 'INVALID_ERROR_RESPONSE', 'An error response must contain numeric code and string message.');
      return;
    }
    const key = `${opposite(record.direction)}:${idKey(message.id as string | number)}`;
    const request = pending.get(key);
    if (!request) {
      const code = completed.has(key) ? 'DUPLICATE_RESPONSE' : 'ORPHAN_RESPONSE';
      add(index, 'error', code, code === 'DUPLICATE_RESPONSE' ? 'A response was received more than once for the same request.' : 'No outstanding request from the opposite direction matches this response.');
      return;
    }
    pending.delete(key);
    completed.add(key);
  });

  for (const request of pending.values()) {
    add(request.index, 'warning', 'UNANSWERED_REQUEST', 'Request has no matching response before the trace ended.');
  }
  return findings.sort((a, b) => a.index - b.index || a.code.localeCompare(b.code));
}
