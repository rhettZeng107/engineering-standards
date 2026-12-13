'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const guard = path.join(__dirname, 'subapp-frontend-guard.js');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-static-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  function write(file, content) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  }
  write('package.json', '{}');
  const check = () =>
    spawnSync(process.execPath, [guard, '--check', root], { encoding: 'utf8', timeout: 5000 });
  return { write, check };
}
const bridge =
  "window.addEventListener('message', receive);\nconst types=['bp-route-sync','subapp-ready','bp-context-sync','subapp-context-applied'];";
test('generated manifest and MJS V1 without public copy', (t) => {
  const { write, check } = fixture(t);
  write('scripts/generate-manifest.mjs', "const output = 'menu-manifest.json';");
  write('src/utils/bpSubAppBridge.mjs', bridge);
  const r = check();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /bp-route-sync/);
  assert.doesNotMatch(r.stdout, /跳过|全部通过/);
});
test('legacy, comments and test sources cannot satisfy V1 routing', (t) => {
  const { write, check } = fixture(t);
  write('public/menu-manifest.json', '{}');
  write(
    'src/legacy.ts',
    "window.addEventListener('message', receive); const msg='subapp-router-change'; // 'bp-route-sync'",
  );
  write('src/bridge.test.mjs', bridge);
  write('src/__tests__/bridge.js', bridge);
  const r = check();
  assert.equal(r.status, 2);
  assert.match(r.stdout, /bp-route-sync/);
});
test('split bridge files work. A route constant alone cannot pass as a listener', (t) => {
  const { write, check } = fixture(t);
  write('public/menu-manifest.dev.json', '{}');
  write('src/protocol.ts', "const route = 'bp-route-sync';");
  assert.equal(check().status, 2);
  write('src/start.ts', "window.addEventListener('message', receive);");
  const r = check();
  assert.equal(r.status, 0);
  assert.match(r.stdout, /握手/);
});
test('unrelated repository reports skipped, no false success', (t) => {
  const { check } = fixture(t);
  const r = check();
  assert.match(r.stdout, /SKIP/);
  assert.doesNotMatch(r.stdout, /全部通过/);
});
test('legacy shell guard remains applicable without a menu manifest', (t) => {
  const { write, check } = fixture(t);
  write('src/index.jsx', 'if(window.__POWERED_BY_WUJIE__) start();');
  write('src/layout/index.jsx', 'const shell=<div><Header/><Sider/>退出登录</div>');
  const r = check();
  assert.equal(r.status, 2);
  assert.match(r.stdout, /layout/);
  assert.doesNotMatch(r.stdout, /缺.*bp-route-sync/);
});
test('deployment tests can live in pipeline-e2e and use injected BP settings', (t) => {
  const { write, check } = fixture(t);
  write('public/menu-manifest.json', '{}');
  write('src/bridge.js', bridge);
  write('pipeline-e2e/tests/page.spec.ts', 'await page.goto(process.env.E2E_BP_URL); page.frameLocator("iframe");');
  const r = check();
  assert.equal(r.status, 0);
  assert.doesNotMatch(r.stdout, /④/);
});
test('comments, BP port and a shell target do not establish BP E2E', (t) => {
  const { write, check } = fixture(t);
  write('public/menu-manifest.json', '{}');
  write('src/bridge.js', bridge);
  write('pipeline-e2e/playwright.config.ts', "const target = process.env.E2E_TARGET || 'http://localhost:8002/MDM';");
  write('pipeline-e2e/tests/boot.spec.ts', '// BP /bp/ iframe login is tested elsewhere');
  const r = check();
  assert.equal(r.status, 0);
  assert.match(r.stdout, /④/);
});
