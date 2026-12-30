#!/usr/bin/env node
/** Portable local board, command evidence and explicit event ingestion.
 * Node >=22, built-ins only. Does not call provider APIs or register native hooks.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function requireThat(condition, message) { if (!condition) throw new Error(message); }
export function ident(value) {
  requireThat(typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(value), 'Invalid identifier');
  return value;
}
const own = (obj, key) => Object.hasOwn(obj, key);
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID().replaceAll('-', '');
export function redact(value) {
  return String(value)
    .replace(/((?:authorization|password|passwd|token|secret|api[_-]?key)\s*[=:]\s*)(?:Bearer\s+)?[^\s,;]+/gi, '$1[REDACTED]')
    .replace(/(?:sk-|ghp_|xox[baprs]-)[A-Za-z0-9_-]{12,}/g, '[REDACTED]');
}
export function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) =>
    [key, /^(password|passwd|token|secret|api[_-]?key|authorization)$/i.test(key) ? '[REDACTED]' : clean(item)]));
  return typeof value === 'string' ? redact(value) : value;
}
export function canonical(value) {
  let current = path.resolve(value);
  const suffix = [];
  while (!fs.existsSync(current)) {
    requireThat(!fs.lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink(), 'Dangling symlink: ' + current);
    const parent = path.dirname(current);
    requireThat(parent !== current, 'Cannot resolve path');
    suffix.unshift(path.basename(current)); current = parent;
  }
  return path.join(fs.realpathSync(current), ...suffix);
}
export function isWithin(child, parent) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel));
}
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
export function save(file, value) {
  const temp = file + '.' + uid() + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  fs.renameSync(temp, file);
}
export function git(repo, ...args) {
  const result = spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', repo, ...args], { timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
  requireThat(!result.error && result.status === 0, 'Git repository/command unavailable: ' + repo);
  return result.stdout;
}
function gitRoot(repo) {
  requireThat(fs.statSync(repo).isDirectory(), 'Missing repository');
  requireThat(canonical(git(repo, 'rev-parse', '--show-toplevel').toString().trim()) === repo, '--repo must be the actual Git root');
}
/** Byte-compatible with v2 Python fingerprints, including file modes and symlinks. */
export function fingerprint(repo) {
  const h = crypto.createHash('sha256');
  const bytes = git(repo, 'ls-files', '-z', '--cached', '--others', '--exclude-standard');
  const names = new Map(); let start = 0;
  for (let i = 0; i < bytes.length; i++) if (bytes[i] === 0) {
    const name = bytes.subarray(start, i); if (name.length) names.set(name.toString('hex'), name); start = i + 1;
  }
  for (const name of [...names.values()].sort(Buffer.compare)) {
    const file = Buffer.concat([Buffer.from(repo + path.sep), name]);
    h.update(name); h.update(Buffer.from([0]));
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (stat?.isSymbolicLink()) h.update(fs.readlinkSync(file, { encoding: 'buffer' }));
    else if (stat?.isFile()) {
      h.update(String(stat.mode));
      const fd = fs.openSync(file, 'r'); const buffer = Buffer.allocUnsafe(65536);
      try { let n; while ((n = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) h.update(buffer.subarray(0, n)); }
      finally { fs.closeSync(fd); }
    } else h.update(stat?.isDirectory() ? 'submodule-directory' : 'deleted');
  }
  return h.digest('hex');
}
function prefix(value) {
  requireThat(typeof value === 'string' && value.trim(), 'Empty ownership path');
  const raw = value.replaceAll('\\', '/');
  requireThat(!path.posix.isAbsolute(raw) && !/^[a-z]:/i.test(raw) && !raw.split('/').includes('..'), 'Ownership paths must be repository-relative');
  const normalized = path.posix.normalize(raw);
  if (normalized === '.') return '';
  const wildcard = normalized.search(/[*?[{]/);
  let fixed = wildcard < 0 ? normalized : normalized.slice(0, wildcard);
  if (wildcard >= 0) fixed = fixed.includes('/') ? fixed.slice(0, fixed.lastIndexOf('/')) : '';
  return fixed.replace(/\/+$/, '');
}
export function overlap(left, right) {
  const a = prefix(left), b = prefix(right);
  return !a || !b || a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
}
export function dag(tasks) {
  const active = new Set(), done = new Set();
  function visit(key) {
    requireThat(own(tasks, key), 'Unknown dependency: ' + key);
    requireThat(!active.has(key), 'Dependency cycle: ' + key);
    if (done.has(key)) return;
    active.add(key); for (const dep of tasks[key].depends) visit(dep); active.delete(key); done.add(key);
  }
  for (const key of Object.keys(tasks)) visit(key);
}
function event(run, kind, data = {}) {
  fs.appendFileSync(path.join(run, 'events.jsonl'), JSON.stringify(clean({ ts: now(), event: kind, ...data })) + '\n', { mode: 0o600 });
}
function current(root, project, runId) {
  const id = ident(runId ?? read(path.join(root, 'current', project + '.json')).run_id);
  const run = path.join(root, 'runs', project, id);
  requireThat(isWithin(canonical(run), root), 'Run outside observability root');
  const state = read(path.join(run, 'state.json'));
  requireThat(state.project === project && state.version === 2, 'Project/state version mismatch');
  return { run, state };
}
function alive(pid) {
  requireThat(Number.isSafeInteger(pid) && pid > 0, 'Invalid lock owner PID; inspect lock manually');
  try { process.kill(pid, 0); return true; }
  catch (error) { if (error.code === 'ESRCH') return false; throw error; }
}
async function withLock(root, project, operation) {
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const directory = path.join(root, project + '.lock.d');
  try { fs.mkdirSync(directory, { mode: 0o700 }); }
  catch (error) { if (error.code === 'EEXIST') throw new Error('Observability writer busy or orphan lock; inspect before unlock (not a task failure)'); throw error; }
  const owner = { pid: process.pid, hostname: os.hostname(), token: uid(), created_at: now() };
  const file = path.join(directory, 'owner.json');
  try {
    save(file, owner);
    return await operation(childPid => { owner.child_pid = childPid; save(file, owner); });
  } finally {
    // Remove only the lock this invocation owns; never steal another writer's lock.
    if (fs.existsSync(file) && read(file).token === owner.token) { fs.unlinkSync(file); fs.rmdirSync(directory); }
  }
}
function freshChecks(state, task) {
  requireThat(Object.keys(task.checks).length, 'No checks recorded');
  const hash = fingerprint(state.repo);
  for (const check of Object.values(task.checks)) {
    requireThat(check.exit_code === 0, 'Failed check: ' + check.name);
    requireThat(check.repo_hash === hash, 'Stale evidence: repository changed');
    if (check.cwd_hash) requireThat(check.cwd_hash === fingerprint(check.cwd), 'Stale external QA evidence');
  }
}
function report(run, state) {
  const lines = ['# Run ' + state.run_id, '', 'Status: ' + state.status, 'Provider: ' + state.provider,
    'Workflow: ' + state.workflow, 'Risk: ' + state.level, '', '| Task | Agent | Status | Attempts | Dependencies |', '|---|---|---|---|---|'];
  for (const [key, task] of Object.entries(state.tasks)) lines.push(`| ${key} | ${task.agent} | ${task.status} | ${task.attempts} | ${task.depends.join(', ')} |`);
  lines.push('', 'Passed applies to registered evidence only. Native loading, browser and design checks require separate evidence.', '');
  const file = path.join(run, 'report.md'); fs.writeFileSync(file, lines.join('\n'), { mode: 0o600 }); return file;
}
function sameKeys(left, right) { return JSON.stringify([...new Set(left)].sort()) === JSON.stringify([...new Set(right)].sort()); }
const csv = value => value ? value.split(',').map(x => x.trim()) : [];
const text = value => typeof value === 'string' && value.trim().length > 0;

async function runCommand(command, cwd, timeout, recordChild) {
  requireThat(Number.isFinite(timeout) && timeout > 0, 'Timeout must be positive seconds');
  const limit = 8 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    let child;
    try { child = spawn(command[0], command.slice(1), { cwd, shell: false, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (error) { resolve({ code: 127, output: String(error) }); return; }
    let forced = null, captured = 0, timer; const chunks = [];
    function killTree(code, message) {
      if (forced) return; forced = { code, message };
      try { if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL'); else child.kill('SIGKILL'); }
      catch (error) { if (error.code !== 'ESRCH') chunks.push(Buffer.from('\nKill failed: ' + error.code)); }
    }
    child.once('spawn', () => {
      try { recordChild(child.pid); }
      catch (error) { killTree(125, 'Cannot persist child process checkpoint'); reject(error); }
    });
    for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => {
      const remaining = limit - captured;
      if (remaining > 0) chunks.push(chunk.subarray(0, remaining));
      captured += chunk.length;
      if (captured > limit) killTree(125, 'Output exceeded 8 MiB; captured output truncated');
    });
    child.once('error', error => { forced = { code: 127, message: String(error) }; });
    timer = setTimeout(() => killTree(124, 'Timed out; inspect process descendants before restart'), timeout * 1000);
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      const exitCode = forced?.code ?? code ?? (128 + (os.constants.signals[signal] ?? 1));
      resolve({ code: exitCode, output: Buffer.concat(chunks).toString('utf8') + (forced ? '\n' + forced.message : '') });
    });
  });
}
async function stdinEvent(provider) {
  const chunks = []; let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length; requireThat(size <= 65536, 'Event too large'); chunks.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  requireThat(data && typeof data === 'object' && !Array.isArray(data), 'Event must be object');
  const kind = provider === 'claude-code' ? data.hook_event_name : data.event;
  requireThat(text(kind), 'Event name missing');
  return { provider, provider_event: kind.slice(0, 120), task_id: String(data.task_id ?? '').slice(0, 120),
    agent: String(data.agent ?? data.agent_id ?? '').slice(0, 120), status: String(data.status ?? '').slice(0, 120), message: String(data.message ?? '').slice(0, 2000) };
}
export async function execute(a) {
  const root = canonical(a.root), repo = canonical(a.repo), project = ident(a.project);
  requireThat(!isWithin(root, repo) && !isWithin(repo, root), 'Observability root must be separate from repository');
  gitRoot(repo); // Before creating locks/directories.
  if (a.cmd === 'unlock') {
    requireThat(text(a.reason), 'Explicit recovery reason required');
    const directory = path.join(root, project + '.lock.d'), file = path.join(directory, 'owner.json'), owner = read(file);
    requireThat(owner.hostname === os.hostname(), 'Lock host differs; inspect manually');
    requireThat(!alive(owner.pid), 'Lock owner is still alive');
    if (owner.child_pid) requireThat(!alive(owner.child_pid), 'Recorded check process is still alive');
    requireThat(read(file).token === owner.token, 'Lock owner changed');
    fs.appendFileSync(path.join(root, 'lock-recovery.jsonl'), JSON.stringify(clean({ ts: now(), project, owner, reason: a.reason })) + '\n', { mode: 0o600 });
    fs.unlinkSync(file); fs.rmdirSync(directory); console.log('Unlocked; reconcile state and processes before resume'); return 0;
  }
  // Read stdin before holding a writer lock indefinitely for a missing payload.
  const incoming = a.cmd === 'event' ? await stdinEvent(a.provider) : null;
  return withLock(root, project, async recordChild => {
    const pointer = path.join(root, 'current', project + '.json');
    if (a.cmd === 'start') {
      requireThat(!fs.existsSync(pointer), 'Active run exists; finish it first');
      const commit = git(repo, 'rev-parse', '--verify', 'HEAD').toString().trim();
      const baseline = fingerprint(repo), runId = 'run-' + uid().slice(0, 16), run = path.join(root, 'runs', project, runId);
      fs.mkdirSync(run, { recursive: true, mode: 0o700 }); fs.mkdirSync(path.dirname(pointer), { recursive: true, mode: 0o700 });
      const state = { version: 2, run_id: runId, project, repo, workflow: a.workflow, level: a.level,
        provider: a.provider, model: a.model, max_retries: Number(a.max_retries), title: redact(a.title), status: 'running',
        started_at: now(), tasks: {}, commit, baseline };
      save(path.join(run, 'state.json'), state); save(pointer, { run_id: runId }); event(run, 'run.start', { provider: a.provider, workflow: a.workflow });
      console.log(run); return 0;
    }
    const { run, state } = current(root, project, a.run);
    requireThat(state.repo === repo, '--repo does not match the run');
    if (a.cmd === 'board') { console.log(JSON.stringify(state, null, 2)); return 0; }
    if (a.cmd === 'report') { console.log(report(run, state)); return 0; }
    requireThat(state.status === 'running', 'Run already finished; read only');
    if (a.cmd === 'event') { event(run, 'provider.event', incoming); console.log('{}'); return 0; }
    const tasks = state.tasks;
    if (a.cmd === 'task') {
      ident(a.id); ident(a.agent); requireThat(!own(tasks, a.id), 'Task already exists; use transition');
      const paths = csv(a.paths), criteria = csv(a.criteria), depends = csv(a.depends);
      for (const item of paths) prefix(item);
      requireThat(a.access !== 'read' || !paths.length, 'Read-only task cannot claim write paths');
      requireThat(a.access !== 'write' || paths.length, 'Writer requires explicit ownership paths');
      requireThat(state.workflow !== 'qa-only' || a.access === 'read', 'QA-only cannot claim application writes');
      requireThat(criteria.length && criteria.every(text) && new Set(criteria).size === criteria.length, 'Unique nonempty criteria required');
      requireThat(depends.every(text) && new Set(depends).size === depends.length, 'Invalid dependencies');
      tasks[a.id] = { agent: a.agent, access: a.access, paths, depends, criteria, status: 'planned', checks: {}, result: null,
        attempts: 0, retry_window_attempts: 0, failures: [], epoch: 0 };
      dag(tasks); event(run, 'task.create', { task: a.id, agent: a.agent });
    } else if (a.cmd === 'finish') {
      if (a.status === 'passed') {
        requireThat(Object.keys(tasks).length && Object.values(tasks).every(t => t.status === 'passed'), 'All tasks must pass; otherwise use partial/failed');
        for (const task of Object.values(tasks)) freshChecks(state, task);
        if (state.level !== 'quick') {
          const workers = new Set(Object.values(tasks).filter(t => t.access === 'write').map(t => t.agent));
          const reviews = Object.values(tasks).filter(t => t.access === 'read' && t.review_of?.length);
          requireThat(reviews.length, 'Independent review missing; finish partial');
          requireThat(reviews.every(t => !workers.has(t.agent)), 'Reviewer also implemented; finish partial');
          const reviewed = new Set(reviews.flatMap(t => t.review_of));
          requireThat(Object.entries(tasks).every(([key, t]) => t.access !== 'write' || reviewed.has(key)), 'Not all implementation tasks reviewed');
        }
      }
      state.status = a.status; state.finished_at = now(); event(run, 'run.finish', { status: a.status });
    } else {
      requireThat(own(tasks, a.task), 'Unknown task'); const task = tasks[a.task];
      if (a.cmd === 'transition') {
        let status = a.status;
        if (status === 'started') {
          requireThat(['planned', 'failed', 'blocked'].includes(task.status), 'Invalid start transition');
          requireThat(task.status !== 'blocked' || (!task.escalated && text(a.reason)), 'Blocked task requires reason; escalation needs resume');
          requireThat(task.depends.every(d => tasks[d]?.status === 'passed'), 'Dependency not passed');
          for (const [key, other] of Object.entries(tasks)) if (key !== a.task && other.status === 'started')
            requireThat(!task.paths.some(p => other.paths.some(q => overlap(p, q))), 'Write ownership conflict: ' + key);
          requireThat(task.retry_window_attempts < 1 + state.max_retries, 'Two retries exhausted: escalate and resume explicitly');
          task.attempts++; task.retry_window_attempts++; task.epoch++; task.checks = {}; task.result = null; task.review_of = [];
        } else if (status === 'passed') {
          requireThat(task.status === 'started', 'Task must be started'); freshChecks(state, task);
          requireThat(task.result?.status === 'done', 'Validated done result required');
          requireThat(sameKeys(task.result.checks, Object.keys(task.checks)), 'Result must reference current checks');
        } else if (status === 'failed') {
          requireThat(task.status === 'started' && text(a.reason), 'Only active task can fail; reason required');
          task.failures.push({ attempt: task.attempts, reason: redact(a.reason) });
          if (task.retry_window_attempts >= 1 + state.max_retries) { task.escalated = true; status = 'blocked'; }
        } else requireThat(text(a.reason) && task.status !== 'passed', 'Block requires reason and unfinished task');
        task.status = status; event(run, 'task.transition', { task: a.task, status, reason: redact(a.reason ?? ''), attempt: task.attempts });
      } else if (a.cmd === 'resume') {
        requireThat(task.status === 'blocked' && task.escalated && text(a.reason), 'No escalation to resume or reason missing');
        task.retry_window_attempts = 0; task.escalated = false; task.status = 'planned';
        event(run, 'task.resume', { task: a.task, reason: redact(a.reason), previous_failures: task.failures.length });
      } else if (a.cmd === 'check') {
        requireThat(task.status === 'started', 'Check requires active task'); ident(a.name);
        requireThat(a.command.length, 'Command required after --'); const cwd = canonical(a.cwd ?? repo);
        gitRoot(cwd); const before = fingerprint(repo), external = cwd !== repo ? fingerprint(cwd) : null;
        const { code, output } = await runCommand(a.command, cwd, Number(a.timeout), recordChild);
        const check = { name: a.name, exit_code: code, repo_hash: before, cwd, cwd_hash: external, epoch: task.epoch, log: 'check-' + uid() + '.log' };
        fs.writeFileSync(path.join(run, check.log), redact(output), { mode: 0o600 }); task.checks[a.name] = check; task.result = null;
        if (code !== 0) {
          task.failures.push({ attempt: task.attempts, reason: 'check failed: ' + a.name, cause_status: 'detected' });
          task.escalated = task.retry_window_attempts >= 1 + state.max_retries;
          task.status = task.escalated || code === 124 ? 'blocked' : 'failed';
        }
        event(run, 'check', { task: a.task, ...check }); save(path.join(run, 'state.json'), state); console.log(JSON.stringify(check)); return code;
      } else if (a.cmd === 'result') {
        requireThat(task.status === 'started', 'Result requires active task'); const result = read(a.file);
        requireThat(result?.task_id === a.task && result.agent === task.agent, 'Result ownership mismatch');
        requireThat(['done', 'partial', 'blocked'].includes(result.status), 'Invalid result status');
        const criteria = result.criteria;
        requireThat(criteria && !Array.isArray(criteria) && typeof criteria === 'object' && sameKeys(Object.keys(criteria), task.criteria), 'Result must cover every criterion');
        for (const value of Object.values(criteria)) requireThat(value && typeof value === 'object' && ['met', 'not_met', 'unverifiable'].includes(value.outcome) && text(value.evidence), 'Criterion outcome/evidence required');
        requireThat(Array.isArray(result.checks) && result.checks.every(text) && sameKeys(result.checks, Object.keys(task.checks)), 'Result must cite current registered checks');
        if (result.status === 'done') {
          requireThat(Object.values(criteria).every(v => v.outcome === 'met') && !result.unverified?.length && !result.contract_deviations?.length, 'Done result contains incomplete criteria or deviations');
          // Reject truthy non-array values as well, rather than bypassing via .length.
          requireThat((result.unverified === undefined || Array.isArray(result.unverified)) && (result.contract_deviations === undefined || Array.isArray(result.contract_deviations)), 'Result lists must be arrays');
          freshChecks(state, task);
        }
        const review = result.review_of ?? []; requireThat(Array.isArray(review), 'review_of must be list');
        for (const target of review) requireThat(task.access === 'read' && own(tasks, target) && task.depends.includes(target) && tasks[target].agent !== task.agent, 'Independent review must depend on another agent task');
        task.review_of = review; task.result = clean(result); event(run, 'result', { task: a.task, status: result.status });
      } else if (a.cmd === 'failure') {
        const diagnostic = clean({ at: now(), cause_status: a.cause_status, description: a.description, stage: a.stage,
          severity: a.severity, strategy: a.strategy, evidence: a.evidence, next_action: a.next_action, attempt: task.attempts });
        task.diagnoses ??= []; task.diagnoses.push(diagnostic); event(run, 'failure.analysis', { task: a.task, ...diagnostic });
      } else if (a.cmd === 'decision') event(run, 'decision', { task: a.task, text: redact(a.text) });
    }
    save(path.join(run, 'state.json'), state);
    if (a.cmd === 'finish' && fs.existsSync(pointer) && read(pointer).run_id === state.run_id) fs.unlinkSync(pointer);
    console.log(a.cmd === 'finish' ? report(run, state) : 'OK'); return 0;
  });
}
const schemas = {
  start: { workflow: true, title: '', level: 'standard', provider: 'codex', model: 'inherit', max_retries: '2' },
  task: { id: true, agent: true, access: 'read', paths: '', depends: '', criteria: true },
  transition: { task: true, status: true, reason: null }, resume: { task: true, reason: true },
  check: { task: true, name: true, cwd: null, timeout: '300' }, result: { task: true, file: true },
  failure: { task: true, cause_status: true, description: true, stage: true, severity: true, strategy: true, evidence: true, next_action: true },
  decision: { task: true, text: true }, finish: { status: true }, board: {}, report: {},
  event: { provider: 'manual' }, unlock: { reason: true },
};
function parseOptions(argv, schema, allowCommand = false) {
  const options = Object.fromEntries(Object.entries(schema).map(([k,v]) => [k, v === true ? undefined : v])); let command = [];
  while (argv.length) {
    const argument = argv.shift();
    if (argument === '--' && allowCommand) { command = argv.splice(0); break; }
    requireThat(argument.startsWith('--'), 'Unexpected argument: ' + argument);
    const match = /^--([^=]+)(?:=(.*))?$/.exec(argument), key = match[1].replaceAll('-', '_');
    requireThat(own(schema, key), 'Unknown option: ' + argument);
    const value = match[2] ?? argv.shift(); requireThat(value !== undefined, 'Value required: ' + argument); options[key] = value;
  }
  for (const [key, value] of Object.entries(schema)) if (value === true) requireThat(text(options[key]), '--' + key.replaceAll('_','-') + ' required');
  return { ...options, command };
}
export function parseArgs(argv) {
  const input = [...argv], globals = [];
  while (input[0]?.startsWith('--')) {
    const flag = input.shift(); globals.push(flag);
    if (!flag.includes('=')) globals.push(input.shift());
  }
  const cmd = input.shift(); requireThat(own(schemas, cmd), 'Unknown command; use --help');
  const a = { ...parseOptions(globals, { root: true, project: true, repo: true, run: null }), ...parseOptions(input, schemas[cmd], cmd === 'check'), cmd };
  const choice = (key, values) => requireThat(values.includes(a[key]), 'Invalid ' + key + ': ' + a[key]);
  if (cmd === 'start') {
    choice('workflow', ['new-feature','bugfix','refactor','qa-only']); choice('level', ['quick','standard','deep']); choice('provider',['codex','claude-code','manual']); choice('max_retries',['0','1','2']);
  }
  if (cmd === 'event') choice('provider',['codex','claude-code','manual']);
  if (cmd === 'task') choice('access',['read','write']);
  if (cmd === 'transition') choice('status',['started','passed','failed','blocked']);
  if (cmd === 'finish') choice('status',['passed','failed','partial','aborted']);
  if (cmd === 'failure') { choice('cause_status',['detected','hypothesis','confirmed']); choice('severity',['low','medium','high','critical']); }
  return a;
}
export async function main(argv = process.argv.slice(2)) {
  process.umask(0o077);
  if (argv.includes('--help') && !argv.includes('--')) {
    console.log('node obs_run.mjs --root ROOT --project ID --repo GIT_ROOT [--run ID] COMMAND [OPTIONS]\nCommands: '+Object.keys(schemas).join(', ')+'\ncheck --task ID --name NAME [--timeout SECONDS] -- ARGV...\nevent [--provider manual|codex|claude-code] < event.json\nGlobal options must precede command. See references/observability.md.'); return 0;
  }
  try { requireThat(Number(process.versions.node.split('.')[0]) >= 22, 'Node.js >=22 required'); return await execute(parseArgs(argv)); }
  catch (error) { console.error('ERROR: ' + redact(error.message)); return 2; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
