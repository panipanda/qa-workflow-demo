export function collect(suites, results = []) {
  for (const suite of suites || []) {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        results.push({
          title: spec.title,
          outcome: test.status,
          attempts: (test.results || []).map(run => ({
            status: run.status, durationMs: run.duration,
            errors: (run.errors || []).map(e => (e.message || '').replace(/\x1b\[[0-9;]*m/g, '').slice(0, 1000)),
          })),
        });
      }
    }
    collect(suite.suites, results);
  }
  return results;
}

export function mutationCaught(run, expectedStatus) {
  const test = run.tests[0];
  const attempt = test?.attempts[0];
  // An infrastructure error or unrelated assertion does not count as killing a mutation.
  const relevantError = attempt?.errors.some(message =>
    new RegExp('Expected:\\s*' + expectedStatus + '\\b').test(message) &&
    /Received:\s*201\b/.test(message));
  return run.exitCode === 1 && run.globalErrors === 0 && run.tests.length === 1 &&
    test.outcome === 'unexpected' && attempt?.status === 'failed' && relevantError === true;
}

export function baselineMetrics(tests) {
  const grouped = new Map();
  for (const test of tests) {
    const statuses = grouped.get(test.title) || [];
    statuses.push(...test.attempts.map(a => a.status));
    grouped.set(test.title, statuses);
  }
  const all = [...grouped.values()].flat();
  const passed = all.filter(status => status === 'passed').length;
  const inconsistentTests = [...grouped].filter(([, statuses]) =>
    statuses.includes('passed') && statuses.some(s => s !== 'passed')).map(([title]) => title);
  return {
    observedExecutions: all.length,
    passed,
    passRate: all.length ? passed / all.length : null,
    distinctTests: grouped.size,
    repeatsPerTest: [...grouped.values()].map(statuses => statuses.length),
    inconsistentTests,
  };
}
