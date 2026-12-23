import { test, expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const start = '2026-01-01T09:00:00Z';
const end = '2026-01-01T10:00:00Z';
const entry = (workerId: string, clientId = 'offline-1', from = start, to = end) =>
  ({ workerId, clientId, start: from, end: to });
const sync = (request: APIRequestContext, data: object) => request.post('/api/entries', { data });
async function summary(request: APIRequestContext, workerId: string) {
  const res = await request.get('/api/entries', { params: { workerId } });
  expect(res.status()).toBe(200);
  return res.json();
}

let worker: string;
test.beforeEach(() => { worker = randomUUID(); });

test('R-1 creates one entry with correct duration', async ({ request }) => {
  const res = await sync(request, entry(worker));
  expect(res.status()).toBe(201);
  expect((await res.json()).entry.durationSeconds).toBe(3600);
  const state = await summary(request, worker);
  expect(state.entries).toHaveLength(1);
  expect(state.totalSeconds).toBe(3600);
});

test('R-2a retries same entry without duplicate time', async ({ request }) => {
  const data = entry(worker);
  const first = await sync(request, data);
  expect(first.status()).toBe(201);
  const original = (await first.json()).entry;
  const retry = await sync(request, data);
  expect(retry.status()).toBe(200);
  expect((await retry.json()).entry.id).toBe(original.id);
  const state = await summary(request, worker);
  expect(state.entries).toHaveLength(1);
  expect(state.totalSeconds).toBe(3600);
});

test('R-2b rejects changed payload for same client ID', async ({ request }) => {
  expect((await sync(request, entry(worker))).status()).toBe(201);
  const res = await sync(request, entry(worker, 'offline-1', start, '2026-01-01T11:00:00Z'));
  expect(res.status()).toBe(409);
  expect((await res.json()).error).toBe('IDEMPOTENCY_CONFLICT');
  const state = await summary(request, worker);
  expect(state.entries).toHaveLength(1);
  expect(state.entries[0].end).toBe(end);
  expect(state.totalSeconds).toBe(3600);
});

test('R-3a rejects overlapping entry without changing total', async ({ request }) => {
  expect((await sync(request, entry(worker))).status()).toBe(201);
  const res = await sync(request, entry(worker, 'offline-2', '2026-01-01T09:30:00Z', '2026-01-01T10:30:00Z'));
  expect(res.status()).toBe(409);
  expect((await res.json()).error).toBe('OVERLAPPING_ENTRY');
  const state = await summary(request, worker);
  expect(state.entries).toHaveLength(1);
  expect(state.totalSeconds).toBe(3600);
});

test('R-3b accepts adjacent half-open interval', async ({ request }) => {
  expect((await sync(request, entry(worker))).status()).toBe(201);
  expect((await sync(request, entry(worker, 'offline-2', end, '2026-01-01T10:30:00Z'))).status()).toBe(201);
  const state = await summary(request, worker);
  expect(state.entries).toHaveLength(2);
  expect(state.totalSeconds).toBe(5400);
});

test('R-4 isolates client IDs and entries across workers', async ({ request }) => {
  const other = randomUUID();
  expect((await sync(request, entry(worker))).status()).toBe(201);
  expect((await sync(request, entry(other))).status()).toBe(201);
  const a = await summary(request, worker);
  const b = await summary(request, other);
  expect(a.entries).toHaveLength(1);
  expect(b.entries).toHaveLength(1);
  expect(a.entries[0].workerId).toBe(worker);
  expect(b.entries[0].workerId).toBe(other);
  expect(a.totalSeconds).toBe(3600);
  expect(b.totalSeconds).toBe(3600);
});

test('R-5 rejects invalid dates, zero and negative duration', async ({ request }) => {
  for (const [key, from, to] of [
    ['zero', start, start], ['negative', end, start], ['invalid', 'not-a-date', end],
    ['rollover', '2026-02-31T09:00:00Z', '2026-03-04T09:00:00Z'],
  ]) {
    const res = await sync(request, entry(worker, key, from, to));
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toBe('INVALID_ENTRY');
  }
  const state = await summary(request, worker);
  expect(state.entries).toHaveLength(0);
  expect(state.totalSeconds).toBe(0);
});

test('R-6 UI shows sync, replay and rejection with accurate total', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Worker ID').fill(worker);
  await page.getByLabel('Client entry ID').fill('offline-1');
  await page.getByRole('button', { name: 'Sync entry' }).click();
  await expect(page.getByRole('status')).toHaveText('Entry synced');
  await expect(page.getByText('3600 seconds', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sync entry' }).click();
  await expect(page.getByRole('status')).toHaveText('Already synced');
  await expect(page.getByText('3600 seconds', { exact: true })).toBeVisible();
  await page.getByLabel('Client entry ID').fill('offline-2');
  await page.getByRole('button', { name: 'Sync entry' }).click();
  await expect(page.getByRole('status')).toHaveText('Sync rejected: OVERLAPPING_ENTRY');
  await expect(page.getByText('3600 seconds', { exact: true })).toBeVisible();
});
