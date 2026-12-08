export type EventType =
  | 'request-start'
  | 'factory-start'
  | 'factory-settled'
  | 'extensions-settled'
  | 'response-sent'
  | 'request-failed'
  | 'close-start'
  | 'close-resolved';

export interface TraceEvent {
  event: EventType;
  requestId?: string | number;
}

export interface Diagnostic {
  code: string;
  line: number;
  message: string;
}

const requestEvents = new Set<EventType>([
  'factory-start',
  'factory-settled',
  'extensions-settled',
  'response-sent',
  'request-failed',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRequestId(value: unknown): value is string | number {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

export function parseTraceLine(value: unknown): TraceEvent | undefined {
  if (!isRecord(value) || typeof value.event !== 'string') return undefined;
  const allowed: readonly string[] = [
    'request-start', 'factory-start', 'factory-settled', 'extensions-settled',
    'response-sent', 'request-failed', 'close-start', 'close-resolved',
  ];
  if (!allowed.includes(value.event)) return undefined;
  if (requestEvents.has(value.event as EventType) || value.event === 'request-start') {
    if (!isRequestId(value.requestId)) return undefined;
    return { event: value.event as EventType, requestId: value.requestId };
  }
  return { event: value.event as EventType };
}

export function checkDrainTrace(lines: readonly string[]): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const active = new Map<string, { factory: boolean; extensions: boolean }>();
  let closeStarted = false;
  let closeResolved = false;

  lines.forEach((line, index) => {
    if (!line.trim()) return;
    let raw: unknown;
    try {
      raw = JSON.parse(line) as unknown;
    } catch {
      diagnostics.push({ code: 'INVALID_JSON', line: index + 1, message: 'Line is not valid JSON.' });
      return;
    }
    const event = parseTraceLine(raw);
    if (!event) {
      diagnostics.push({ code: 'INVALID_EVENT', line: index + 1, message: 'Unknown event or invalid requestId.' });
      return;
    }
    const key = event.requestId === undefined ? '' : `${typeof event.requestId}:${String(event.requestId)}`;

    if (event.event === 'close-start') {
      if (closeStarted) diagnostics.push({ code: 'DUPLICATE_CLOSE_START', line: index + 1, message: 'Close was started more than once.' });
      closeStarted = true;
      return;
    }
    if (event.event === 'close-resolved') {
      if (!closeStarted) diagnostics.push({ code: 'CLOSE_RESOLVED_BEFORE_START', line: index + 1, message: 'Close resolved before close-start.' });
      if (closeResolved) diagnostics.push({ code: 'DUPLICATE_CLOSE_RESOLVED', line: index + 1, message: 'Close resolved more than once.' });
      if (active.size > 0) diagnostics.push({ code: 'CLOSE_RESOLVED_WITH_IN_FLIGHT_REQUESTS', line: index + 1, message: `Close resolved while ${active.size} request(s) were still in flight.` });
      closeResolved = true;
      return;
    }
    if (event.event === 'request-start') {
      if (closeStarted) diagnostics.push({ code: 'REQUEST_STARTED_DURING_CLOSE', line: index + 1, message: 'A request started after close began.' });
      if (active.has(key)) diagnostics.push({ code: 'DUPLICATE_REQUEST_START', line: index + 1, message: 'A request ID was started while already active.' });
      else active.set(key, { factory: false, extensions: false });
      return;
    }
    const state = active.get(key);
    if (!state) {
      diagnostics.push({ code: 'EVENT_WITHOUT_ACTIVE_REQUEST', line: index + 1, message: 'Request lifecycle event has no active request.' });
      return;
    }
    if (event.event === 'factory-start') state.factory = true;
    if (event.event === 'factory-settled' && !state.factory) diagnostics.push({ code: 'FACTORY_SETTLED_WITHOUT_START', line: index + 1, message: 'Factory settled without a recorded start.' });
    if (event.event === 'extensions-settled') state.extensions = true;
    if (event.event === 'response-sent' || event.event === 'request-failed') active.delete(key);
  });

  if (closeStarted && !closeResolved) diagnostics.push({ code: 'CLOSE_NOT_RESOLVED', line: lines.length, message: 'Trace ended without close-resolved.' });
  if (active.size > 0) diagnostics.push({ code: 'REQUESTS_STILL_ACTIVE', line: lines.length, message: `Trace ended with ${active.size} active request(s).` });
  return diagnostics;
}
