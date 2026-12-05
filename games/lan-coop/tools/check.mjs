// LOCKED. The one command that decides whether a task is done.
//   npm run check -- T05           all tests up to T05, stops at the first failing file
//   npm run check -- T05 --only    only T05's own tests (fast loop while working; not proof)
//   npm run stress -- T12          all tests up to T12 with 100 random games each (slow)
//   npm run doctor                 is this computer ready?
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { abs, root, MANIFEST, lockedFiles, listFiles, fingerprint } from './lib.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const tasks = JSON.parse(readFileSync(abs('tools/tasks.json'), 'utf8'));
let failed = false;
let testsFailed = false;
const ok = (text) => console.log(`ok    ${text}`);
const warn = (text) => console.log(`WARN  ${text}`);
const fail = (text) => { failed = true; console.log(`FAIL  ${text}`); };

function checkLocked() {
  if (!existsSync(abs(MANIFEST))) return fail(`${MANIFEST} is missing`);
  const sealed = new Map(readFileSync(abs(MANIFEST), 'utf8').trim().split('\n').map((line) => line.trim().split(/\s+/).reverse()));
  const problems = [];
  for (const [file, hash] of sealed) {
    if (!existsSync(abs(file))) problems.push(`${file} was deleted`);
    else if (fingerprint(file) !== hash) problems.push(`${file} was changed`);
  }
  for (const file of lockedFiles()) if (!sealed.has(file)) problems.push(`${file} was added to a locked folder`);
  if (problems.length) {
    for (const p of problems) fail(`locked file: ${p}`);
    console.log('      Undo it (git checkout -- <file>). If you believe a locked file is wrong, write BLOCKED.md.');
  } else ok(`locked files unchanged (${sealed.size})`);
}

function checkRules() {
  const banned = /Date\.now|new Date\b|performance\.now|Math\.random|setTimeout|setInterval|from\s+['"](node:|ws['"])/;
  const shared = listFiles('src/shared').filter((f) => f.endsWith('.js'));
  const dirty = shared.filter((f) => banned.test(readFileSync(abs(f), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')));
  if (dirty.length) fail(`clock, randomness, timer or Node import in: ${dirty.join(', ')}`);
  else ok('src/shared is pure');
  const pkg = JSON.parse(readFileSync(abs('package.json'), 'utf8'));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  if (deps.join() !== 'ws') fail(`the only allowed package is "ws"; found: ${deps.join(', ') || 'none'}`);
  else ok('no extra packages');
  for (const f of listFiles('src').filter((x) => x.endsWith('.js'))) {
    const lines = readFileSync(abs(f), 'utf8').split('\n').length;
    if (lines > 200) warn(`${f} has ${lines} lines (limit 200): split it`);
  }
}

function checkScope(task) {
  const git = spawnSync('git', ['status', '--porcelain', '--untracked-files=all', '--', '.'], { cwd: root, encoding: 'utf8' });
  if (git.status !== 0) return warn('no git repository yet, so changed files cannot be checked (see T00)');
  // Inside a bigger repository git prints paths from the repository root: strip this folder's prefix.
  const prefix = spawnSync('git', ['rev-parse', '--show-prefix'], { cwd: root, encoding: 'utf8' }).stdout.trim();
  const always = ['test/extra/', 'PROGRESS.md', 'BLOCKED.md', 'package-lock.json'];
  const allowed = [...task.files, ...always];
  const outside = git.stdout.split('\n').filter(Boolean).map((l) => l.slice(3).replace(/^"|"$/g, '')).map((f) => (prefix && f.startsWith(prefix) ? f.slice(prefix.length) : f)).filter((f) => !allowed.some((a) => (a.endsWith('/') ? f.startsWith(a) : f === a)));
  if (outside.length) warn(`changed but not part of ${task.id}: ${outside.join(', ')}`);
}

function excerpt(output) {
  const lines = output.split('\n').filter((l) => !/node:internal|node:async_hooks/.test(l));
  const start = lines.findIndex((l) => l.includes('failing tests:'));
  return (start >= 0 ? lines.slice(start, start + 60) : lines.slice(-60)).join('\n');
}

function runFile(file, stress) {
  const seeds = stress ? process.env.FUZZ_SEEDS || '100' : process.env.FUZZ_SEEDS;
  const env = { ...process.env, ...(seeds ? { FUZZ_SEEDS: seeds } : {}) };
  const limit = stress ? 900000 : 180000;
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', `--test-timeout=${stress ? 600000 : 60000}`, file], { cwd: root, env, encoding: 'utf8', timeout: limit, maxBuffer: 64 * 1024 * 1024 });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  const name = file.split('/').pop();
  if (result.error?.code === 'ETIMEDOUT') {
    fail(`${name}: stopped after ${limit / 1000} s. This is usually a loop that never ends.`);
    return false;
  }
  const count = (word) => Number(output.match(new RegExp(`^. ${word} (\\d+)`, 'm'))?.[1] ?? 0);
  if (result.status === 0) {
    ok(`${name} (${count('pass')} tests)`);
    return true;
  }
  fail(`${name}: ${count('fail')} failing, ${count('pass')} passing`);
  console.log(excerpt(output));
  return false;
}

function doctor() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major > 20 || (major === 20 && minor >= 11)) ok(`Node ${process.versions.node}`);
  else fail(`Node ${process.versions.node} is too old: install Node 20.11 or newer`);
  if (spawnSync('git', ['--version']).status === 0) ok('git found');
  else fail('git not found');
  if (existsSync(abs('node_modules/ws/package.json'))) ok('ws installed');
  else fail('run: npm install');
  checkLocked();
  checkRules();
  console.log(`RESULT: ${failed ? 'FAIL' : 'PASS'} doctor`);
}

function main() {
  if (flag('--doctor')) return doctor();
  const id = args.find((a) => /^T\d\d$/.test(a));
  const index = tasks.findIndex((t) => t.id === id);
  if (index < 0) return fail('say which task, for example: npm run check -- T05');
  const task = tasks[index];
  const only = flag('--only');
  console.log('== rules ==');
  checkLocked();
  checkRules();
  checkScope(task);
  console.log(`== tests: ${only ? `${id} only` : `everything up to ${id}`} ==`);
  const files = (only ? [task] : tasks.slice(0, index + 1)).flatMap((t) => t.tests);
  if (!only) files.push(...listFiles('test/extra').filter((f) => f.endsWith('.test.js')));
  if (index >= 21 && !existsSync(abs('node_modules/ws/package.json'))) return fail('run: npm install');
  for (const file of files) if (!runFile(file, flag('--stress'))) { testsFailed = true; break; }
  const kind = only ? ' (--only: not proof that the task is done)' : flag('--stress') ? ' (stress)' : '';
  console.log(`RESULT: ${failed ? 'FAIL' : 'PASS'} ${id}${kind}`);
  if (testsFailed) console.log('Fix the FIRST failing test above, then run the same command again.');
  else if (failed) console.log('Every test passed, but a rule failed: fix the FAIL lines under "== rules ==", then run again.');
}

main();
process.exitCode = failed ? 1 : 0;
