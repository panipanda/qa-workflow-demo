import { randomUUID } from 'node:crypto';

const isoUtc = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;

function instant(value) {
  if (typeof value !== 'string' || !isoUtc.test(value)) return NaN;
  const time = Date.parse(value);
  if (!Number.isFinite(time) || new Date(time).toISOString() !== value.replace('Z', '.000Z')) return NaN;
  return time;
}

export function createStore(fault = 'none') {
  if (!['none', 'duplicate', 'overlap'].includes(fault)) throw new Error('Unknown demo fault');
  const entries = [];
  const list = workerId => entries.filter(entry => entry.workerId === workerId).map(e => ({ ...e }));

  function submit(input) {
    if (!input || typeof input !== 'object') return { status: 400, error: 'INVALID_ENTRY' };
    const { workerId, clientId, start, end } = input;
    const from = instant(start), to = instant(end);
    if (typeof workerId !== 'string' || !workerId.trim() || typeof clientId !== 'string'
        || !clientId.trim() || !Number.isFinite(from) || !Number.isFinite(to) || to <= from) {
      return { status: 400, error: 'INVALID_ENTRY' };
    }

    const previous = entries.find(e => e.workerId === workerId && e.clientId === clientId);
    if (previous) {
      if (previous.start !== start || previous.end !== end)
        return { status: 409, error: 'IDEMPOTENCY_CONFLICT' };
      if (fault !== 'duplicate') return { status: 200, entry: { ...previous } };
    }
    const overlaps = entries.some(e => e.workerId === workerId && from < instant(e.end) &&
      to > instant(e.start));
    if (overlaps && fault !== 'overlap' && !(fault === 'duplicate' && previous))
      return { status: 409, error: 'OVERLAPPING_ENTRY' };

    const entry = { id: randomUUID(), workerId, clientId, start, end, durationSeconds: (to - from) / 1000 };
    entries.push(entry);
    return { status: 201, entry: { ...entry } };
  }

  return { submit, list };
}
