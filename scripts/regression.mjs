import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { collect, mutationCaught, baselineMetrics } from './report.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'outputs/regression');
mkdirSync(out, { recursive: true });

function run(name, fault, args) {
  const reportPath = resolve(out, name + '.json');
  const html = resolve(out, name + '-html');
  if (existsSync(reportPath)) unlinkSync(reportPath);
  const result = spawnSync(process.execPath,
    [resolve(root, 'node_modules/@playwright/test/cli.js'), 'test', ...args], {
      cwd: root, stdio: 'inherit', env: {
        ...process.env, DEMO_FAULT: fault, QA_REPORT: reportPath, QA_HTML: html,
        QA_TEST_OUTPUT: resolve(out, name + '-artifacts')
      },
    });
  if (result.error || !existsSync(reportPath))
    return { name, exitCode: result.status, tests: [], globalErrors: 1, evidenceMissing: true };
  const report = JSON.parse(readFileSync(reportPath, 'utf8'));
  const tests = collect(report.suites);
  return { name, exitCode: result.status, tests, globalErrors: (report.errors || []).length };
}

const previous = resolve(out, 'triage-input.json');
if (existsSync(previous)) unlinkSync(previous);
const baseline = run('baseline', 'none', ['--repeat-each=3']);
const duplicate = run('duplicate', 'duplicate', ['--grep', 'R-2a']);
const overlap = run('overlap', 'overlap', ['--grep', 'R-3a']);
const metrics = baselineMetrics(baseline.tests);
const healthy = baseline.exitCode === 0 && baseline.globalErrors === 0 &&
  metrics.observedExecutions === 24 && metrics.passed === 24 && metrics.distinctTests === 8 &&
  metrics.repeatsPerTest.every(count => count === 3);
const caught = [
  { fault: 'duplicate', requirement: 'R-2', detected: mutationCaught(duplicate, 200) },
  { fault: 'overlap', requirement: 'R-3', detected: mutationCaught(overlap, 409) },
];
const report = {
  baseline: { expectedExecutions: 24, ...metrics },
  seededFaults: caught,
  unexpectedFailures: baseline.tests.filter(t => t.outcome !== 'expected'),
  evidence: { baseline, duplicate, overlap },
  recommendation: healthy && caught.every(f => f.detected) ? 'demo-gate-passed' : 'review-required',
  note: 'Three repeats and two seeded faults are a small controlled sample, not a production quality claim.',
};
writeFileSync(resolve(out, 'triage-input.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ baseline: report.baseline, seededFaults: caught, recommendation: report.recommendation }, null, 2));
process.exitCode = report.recommendation === 'demo-gate-passed' ? 0 : 1;
