import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, mutationCaught, baselineMetrics } from '../scripts/report.mjs';
const result = (status, errors = []) => ({ status, durationMs: 20, errors });
const expectedMutation = { exitCode: 1, globalErrors: 0, tests: [{
  title: 'R-2a', outcome: 'unexpected', attempts: [result('failed', ['Expected: 200\nReceived: 201'])]
}] };

test('counts only intended assertion as mutation detection', () => {
  assert.equal(mutationCaught(expectedMutation, 200), true);
  assert.equal(mutationCaught(expectedMutation, 409), false);
  assert.equal(mutationCaught({ ...expectedMutation, globalErrors: 1 }, 200), false);
  assert.equal(mutationCaught({ ...expectedMutation, exitCode: 0 }, 200), false);
});
test('missing evidence does not count as a killed mutation', () => {
  assert.equal(mutationCaught({ exitCode: 1, globalErrors: 0, tests: [] }, 200), false);
});
test('groups repeated outcomes and flags inconsistent tests', () => {
  const tests = [
    { title: 'A', attempts: [result('passed')] },
    { title: 'A', attempts: [result('failed')] },
    { title: 'B', attempts: [result('passed'), result('passed')] },
  ];
  const metrics = baselineMetrics(tests);
  assert.equal(metrics.passed, 3);
  assert.equal(metrics.observedExecutions, 4);
  assert.deepEqual(metrics.inconsistentTests, ['A']);
});
test('collect recurses into nested Playwright suites', () => {
  const tests = collect([{ suites: [{ specs: [{ title: 'R-1', tests: [{
    status: 'expected', results: [{ status: 'passed', duration: 7, errors: [] }]
  }] }] }] }]);
  assert.equal(tests[0].title, 'R-1');
  assert.equal(tests[0].attempts[0].status, 'passed');
});
