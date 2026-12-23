import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../app/store.mjs';
const base = { workerId: 'worker-A', clientId: 'offline-1', start: '2026-01-01T09:00:00Z', end: '2026-01-01T10:00:00Z' };

test('retry returns original entry and does not mutate total', () => {
  const store = createStore();
  const first = store.submit(base);
  const retry = store.submit(base);
  assert.equal(first.status, 201);
  assert.equal(retry.status, 200);
  assert.equal(retry.entry.id, first.entry.id);
  assert.equal(store.list(base.workerId).length, 1);
});
test('overlap rejected but adjacency allowed', () => {
  const store = createStore();
  store.submit(base);
  assert.equal(store.submit({ ...base, clientId: 'second', start: '2026-01-01T09:30:00Z' }).status, 409);
  assert.equal(store.submit({ ...base, clientId: 'third', start: base.end, end: '2026-01-01T11:00:00Z' }).status, 201);
});
test('changed payload with same key conflicts', () => {
  const store = createStore(); store.submit(base);
  assert.equal(store.submit({ ...base, end: '2026-01-01T11:00:00Z' }).error, 'IDEMPOTENCY_CONFLICT');
});
test('invalid dates never enter store', () => {
  const store = createStore();
  assert.equal(store.submit({ ...base, start: '2026-02-31T09:00:00Z', end: '2026-04-01T10:00:00Z' }).status, 400);
  assert.equal(store.list(base.workerId).length, 0);
});
test('worker scope prevents false duplicate', () => {
  const store = createStore(); store.submit(base);
  assert.equal(store.submit({ ...base, workerId: 'worker-B' }).status, 201);
  assert.equal(store.list('worker-A').length, 1);
  assert.equal(store.list('worker-B').length, 1);
});
test('seeded mutations are real behavior changes, not mocked failure reports', () => {
  const duplicate = createStore('duplicate');
  duplicate.submit(base);
  assert.equal(duplicate.submit(base).status, 201);
  assert.equal(duplicate.list(base.workerId).length, 2);
  const overlap = createStore('overlap');
  overlap.submit(base);
  assert.equal(overlap.submit({ ...base, clientId: 'second', start: '2026-01-01T09:30:00Z' }).status, 201);
  assert.equal(overlap.list(base.workerId).length, 2);
});
