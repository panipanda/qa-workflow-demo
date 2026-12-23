import { defineConfig } from '@playwright/test';

const live = process.argv.includes('--project=render');
const local = 'http://127.0.0.1:8095';
export default defineConfig({
  testDir: './shelter',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: live ? 120000 : 60000,
  reporter: [['list'], ['json', { outputFile: live ? 'outputs/render/report.json' : 'outputs/shelter/report.json' }]],
  outputDir: 'outputs/shelter/results',
  use: { serviceWorkers: 'block', trace: 'off', screenshot: 'off', video: 'off' },
  projects: live
    ? [{ name: 'render', testMatch: 'public.spec.ts', use: { baseURL: 'https://shelter-volunteer.onrender.com' } }]
    : [{ name: 'local', use: { baseURL: local } }],
  webServer: live ? undefined : {
    command: process.platform === 'win32' ? 'gradlew.bat --no-daemon devAdmin' : 'bash gradlew --no-daemon devAdmin',
    cwd: './shelter-volunteer',
    url: local + '/ru',
    reuseExistingServer: false,
    stdout: 'pipe',
    timeout: 600000,
  },
});
