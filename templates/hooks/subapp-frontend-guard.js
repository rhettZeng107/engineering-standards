#!/usr/bin/env node
// BP 子应用静态检查。CLI 按适用范围检查，编辑事件只提示，不能证明实际授权或业务验收。
'use strict';

const fs = require('fs');
const path = require('path');

// ---------- 工具 ----------
function findRepoRoot(startDir) {
  let dir = path.resolve(startDir || process.cwd());
  for (let i = 0; i < 10; i++) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

// 清单可以由构建脚本直接写入部署产物，无须在 public 下保留副本。
function isSubAppRepo(repoRoot) {
  if (!repoRoot) return false;
  const pub = path.join(repoRoot, 'public');
  if (fs.existsSync(pub) && fs.statSync(pub).isDirectory() && fs.readdirSync(pub).some(f => /^menu-manifest.*\.json$/i.test(f))) return true;
  if (['mjs','cjs','js','ts'].some(ext =>
    /menu-manifest/.test(read(path.join(repoRoot,'scripts','generate-manifest.' + ext))))) return true;
  const bridge = read(path.join(repoRoot,'src','utils','bpSubAppBridge.mjs'));
  return /subapp-ready/.test(bridge) && /\b(?:windowRef|window)\.parent\b/.test(bridge);
}

// Wujie 子应用(src 入口处理 __POWERED_BY_WUJIE__ / window.$wujie)— ③ 嵌入外壳门控的范围。
// 采购域是 Wujie 子应用但不发布 menu-manifest,只靠 isSubAppRepo 会整体漏检(踩坑点)。
function isWujieSubApp(repoRoot) {
  if (!repoRoot) return false;
  for (const p of ['src/index.jsx', 'src/index.js', 'src/index.tsx', 'src/main.jsx', 'src/main.js', 'src/main.tsx']) {
    const c = read(path.join(repoRoot, p));
    if (/__POWERED_BY_WUJIE__|window\.\$wujie/.test(c)) return true;
  }
  return false;
}

function listFiles(dir, exts, acc = [], depth = 0) {
  if (depth > 8 || !fs.existsSync(dir)) return acc;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === 'build' || ent.name === 'dist' || ent.name.startsWith('.')) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) listFiles(full, exts, acc, depth + 1);
    else if (exts.some((e) => ent.name.endsWith(e))) acc.push(full);
  }
  return acc;
}

function read(file) { try { return fs.readFileSync(file, 'utf8'); } catch (_) { return ''; } }

// ---------- 检查逻辑 ----------
// request.js 的 axios 实例是否设了默认 baseURL(设了则 service 不必各自传)
function hasDefaultBaseURL(repoRoot) {
  for (const p of ['src/utils/request.js', 'src/utils/http.js', 'src/utils/request.ts']) {
    const c = read(path.join(repoRoot, p));
    if (!c) continue;
    // axios.create({ ... baseURL ... }) 或 instance.defaults.baseURL =
    if (/axios\.create\s*\(\s*\{[^}]*baseURL/s.test(c)) return true;
    if (/\.defaults\.baseURL\s*=/.test(c)) return true;
  }
  return false;
}

// 单个 service 文件是否每个 request 调用都有 baseURL(或文件级 VITE_/baseURL 前缀)
function serviceMissingBaseURL(content) {
  const hasRequestCall = /\brequest\s*\(/.test(content);
  if (!hasRequestCall) return false;
  const hasBaseURL = /baseURL\s*:/.test(content);
  const hasViteUrl = /import\.meta\.env\.VITE_|process\.env\.VITE_/.test(content);
  // 用字符串拼接 url(如 fixurl + 'xxx')也算指向后端
  const hasUrlConcat = /url\s*:\s*[`'"]?\s*\$\{|url\s*:\s*\w+\s*\+/.test(content);
  return !(hasBaseURL || hasViteUrl || hasUrlConcat);
}

function checkServices(repoRoot) {
  const svcDir = path.join(repoRoot, 'src', 'service');
  if (!fs.existsSync(svcDir)) return { skip: true, missing: [] };
  if (hasDefaultBaseURL(repoRoot)) return { skip: true, missing: [] }; // 有默认 baseURL,service 不必各自传
  const files = listFiles(svcDir, ['.js', '.ts']);
  const missing = files.filter((f) => serviceMissingBaseURL(read(f))).map((f) => path.relative(repoRoot, f));
  return { skip: false, missing };
}

function routingEvidence(repoRoot) {
  const files = listFiles(path.join(repoRoot,'src'), ['.js','.jsx','.mjs','.cjs','.ts','.tsx','.mts','.vue']);
  const result = {listener:false, route:false, ready:false, sync:false, applied:false};
  for (const file of files) {
    if (/(?:^|[/\\])(?:__tests__|__mocks__|tests?|fixtures)(?:[/\\])|\.(?:test|spec|stories)\./i.test(file)) continue;
    const c = read(file).replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|\s)\/\/[^\n]*/gm,'');
    result.listener ||= /addEventListener\s*\(\s*['"]message['"]/.test(c);
    result.route ||= /['"]bp-route-sync['"]/.test(c);
    result.ready ||= /['"]subapp-ready['"]/.test(c);
    result.sync ||= /['"]bp-context-sync['"]/.test(c);
    result.applied ||= /['"]subapp-context-applied['"]/.test(c);
    if (Object.values(result).every(Boolean)) break;
  }
  return result;
}

function checkPostMessageRouter(repoRoot) {
  const {listener,route}=routingEvidence(repoRoot);
  return listener && route;
}

// 文件是否渲染应用自带外壳(antd Header+Sider 或 退出登录组件)
function rendersChrome(content) {
  const hasHeaderSider = /<Header[\s>]/.test(content) && /<Sider[\s>]/.test(content);
  const hasLogout = /<Logout[\s/>]|退出登录|退出登陆/.test(content);
  return hasHeaderSider || hasLogout;
}

// 文件内是否有嵌入判断门控(__POWERED_BY_WUJIE__ / self!==top / isEmbedded)
function hasEmbeddedGate(content) {
  return /__POWERED_BY_WUJIE__|window\.self\s*!==\s*window\.top|isEmbedded/.test(content);
}

// 找 layout 文件(按路径/文件名含 layout 收敛,避免误伤业务卡片里的小 Header)
function findLayoutFiles(repoRoot) {
  const files = listFiles(path.join(repoRoot, 'src'), ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.vue']);
  return files.filter((f) => {
    const norm = f.replace(/\\/g, '/');
    return /\/layout[/.]/i.test(norm) || /layout/i.test(path.basename(f));
  });
}

// 检查 ③(层级感知):layout 层渲染了外壳(Header/Sider/退出登录),则该层必须有 embedded 门控。
// 判定到「层」而非「单文件」—— 父子拆分(index 门控 + HeaderContent/Sider 渲染)是常态,逐文件要求自带门控会误报。
// presence-only(token 仅在 index 入口出现)不算 —— 采购踩坑:index.jsx 有 token 但整个 layout 层无门控,误判通过。
// 例外:加注释 // embedded-gated-by-parent 视为已门控。
function checkEmbedChrome(repoRoot) {
  const chromeFiles = [];
  let layerGated = false;
  for (const f of findLayoutFiles(repoRoot)) {
    const c = read(f);
    if (/embedded-gated-by-parent/.test(c) || hasEmbeddedGate(c)) layerGated = true;
    if (rendersChrome(c)) chromeFiles.push(path.relative(repoRoot, f));
  }
  // 外壳存在但 layout 层无任何门控 → 漏
  const ok = chromeFiles.length === 0 || layerGated;
  return { ok, offenders: ok ? [] : chromeFiles };
}

function checkE2EProd(repoRoot) {
  const files = ['pipeline-e2e', 'e2e'].flatMap(dir =>
    listFiles(path.join(repoRoot,dir), ['.js','.mjs','.ts','.mts']));
  // A shell-only test, a comment about BP or a port number is not an embedded entry.
  const sources = files.map(f => read(f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|\s)\/\/[^\n]*/gm,''));
  const hasBpE2E = sources.some(c => /BpApps|\/bp\/|E2E_BP|businessportal/i.test(c))
    && sources.some(c => /frameLocator\s*\(|contentFrame\s*\(|\.frame\s*\(|iframe/.test(c));
  const prodOk = sources.some(c => /https?:\/\/(?!localhost|127\.0\.0\.1)|E2E_(?:BP|TARGET)/.test(c));
  return {hasBpE2E, prodOk};
}

// ---------- CLI 全仓检查 ----------
function runFullCheck(repoDir) {
  const repoRoot = findRepoRoot(repoDir);
  const menuSubApp = isSubAppRepo(repoRoot);
  const wujieSubApp = isWujieSubApp(repoRoot);
  if (!menuSubApp && !wujieSubApp) {
    console.log('[subapp-guard] SKIP 未识别子应用入口，未检查。');
    process.exit(0);
  }
  const fails = [];
  const warns = [];

  // ③ 同时兼顾旧宿主的嵌入外壳。
  const embed = checkEmbedChrome(repoRoot);
  if (!embed.ok) {
    fails.push('③ layout 渲染了自带外壳，未识别嵌入态控制，请核对实际布局。\n   - ' + embed.offenders.join('\n   - ') + '\n   修:照 AI.REACT.SRM.Contract.2/src/layout/index.jsx 的 isEmbedded 模式,嵌入时不渲染 Header/Sider/Logout');
  }

  // ①②④ service/router/E2E 契约 —— menu-manifest 子应用才查
  if (menuSubApp) {
    const svc = checkServices(repoRoot);
    if (!svc.skip && svc.missing.length) {
      fails.push(`① service 漏 baseURL(request.js 无默认 baseURL,以下 service 未显式指向后端):\n   - ${svc.missing.join('\n   - ')}`);
    }
    const bridge = routingEvidence(repoRoot);
    if (!bridge.listener || !bridge.route) {
      fails.push('② 未检出 Bridge V1 message 监听及 bp-route-sync 路由处理。请核对实际入口或共享桥实现。');
    } else {
      console.log('② 检出 message 监听与 bp-route-sync，仍须验证实际菜单跳转和上下文握手。');
      if (!bridge.ready || !bridge.sync || !bridge.applied) warns.push('握手消息证据不完整，核对共享桥和运行时 ACK。');
    }
    const e2e = checkE2EProd(repoRoot);
    if (!e2e.hasBpE2E) warns.push('④ 本目录未识别 BP iframe 验收场景，请核对实际部署态测试入口和受影响页面。');
    else if (!e2e.prodOk) warns.push('④ 静态代码无法确认部署态目标，请核对流水线注入的地址与实际结果。');
  }

  console.log(`\n=== Subapp Frontend Guard: ${path.basename(repoRoot)} ===`);
  if (fails.length === 0 && warns.length === 0) { console.log('适用静态检查未发现问题，运行态仍须按实际影响验证。'); process.exit(0); }
  fails.forEach((f) => console.log('❌ ' + f));
  warns.forEach((w) => console.log('⚠️  ' + w));
  console.log('\n参见 standards/subapp-onboarding-guide.md 附录 O 和 templates/subapp-migration-checklist.md');
  process.exit(fails.length ? 2 : 0);
}

// ---------- Hook 模式(即时 warn) ----------
function runHook() {
  let raw = '';
  process.stdin.on('data', (c) => { raw += c; });
  process.stdin.on('end', () => {
    let data; try { data = JSON.parse(raw); } catch (_) { process.exit(0); }
    const tool = String(data.tool_name || '').toLowerCase();
    if (!['edit', 'write', 'multiedit'].includes(tool)) process.exit(0);
    const filePath = (data.tool_input || {}).file_path || '';
    const norm = filePath.replace(/\\/g, '/');
    if (/_template|_archive/.test(norm)) process.exit(0);

    const repoRoot = findRepoRoot(path.dirname(filePath));
    const menuSubApp = isSubAppRepo(repoRoot);
    if (!menuSubApp && !isWujieSubApp(repoRoot)) process.exit(0);

    const msgs = [];
    // ①② service/router 即时检查 —— menu-manifest 子应用才查
    if (menuSubApp && /\/src\/service\/[^/]+\.(js|ts)$/.test(norm) && !hasDefaultBaseURL(repoRoot)) {
      if (serviceMissingBaseURL(read(filePath))) {
        msgs.push(`service ${path.basename(filePath)} 的 request 调用疑似漏 baseURL(request.js 无默认 baseURL)。`);
        msgs.push('  核对共享请求实例和部署态 API 路径，已由公共层处理时不重复配置。');
      }
    }
    if (menuSubApp && (/\/src\/(App|index|main)\.(jsx?|tsx?)$/.test(norm) || /react-router|bpSubAppBridge/i.test(norm))) {
      if (!checkPostMessageRouter(repoRoot)) {
        msgs.push('未检出 Bridge V1 message 监听及 bp-route-sync，请核对实际子应用或共享桥入口。');
      }
    }
    // 编辑 layout 文件 → 查是否渲染外壳却缺 embedded 门控
    if (/\/layout[/.]/i.test(norm) || /layout[^/]*\.(jsx?|tsx?)$/i.test(path.basename(filePath))) {
      const c = read(filePath);
      if (rendersChrome(c) && !checkEmbedChrome(repoRoot).ok) {
        msgs.push('layout 可能重复渲染自带外壳，请核对嵌入态的实际布局。');
        msgs.push('  照 AI.REACT.SRM.Contract.2/src/layout/index.jsx 的 isEmbedded 模式:嵌入时不渲染 Header/Sider/Logout。');
      }
    }
    if (msgs.length) {
      process.stderr.write('\n[Subapp Frontend Guard - 警告(ADR-012 SOP)]\n' + msgs.map((m) => '  ' + m).join('\n') + '\n\n');
    }
    process.exit(0);
  });
}

// ---------- 入口 ----------
if (require.main === module && process.argv.includes('--check')) {
  const idx = process.argv.indexOf('--check');
  runFullCheck(process.argv[idx + 1] || process.cwd());
} else if (require.main === module) {
  runHook();
}

module.exports = { hasDefaultBaseURL, serviceMissingBaseURL, checkPostMessageRouter, checkEmbedChrome, rendersChrome, hasEmbeddedGate, isSubAppRepo };
