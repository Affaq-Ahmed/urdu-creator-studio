/**
 * scripts/agent-review.sh against a throwaway git repository and a scripted mock reviewer
 * (AGENT_REVIEW_REVIEWER). Covers the fail-closed rules: only a valid, fresh, consistent
 * result counts; timeouts, failures and repository changes are INCONCLUSIVE; the review
 * limit is persisted and cannot be bypassed by starting a new run.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SCRIPT = path.resolve(__dirname, '../agent-review.sh');
const PASS = 0;
const BLOCKED = 2;
const INCONCLUSIVE = 3;
const REFUSED = 4;

jest.setTimeout(60_000);

// Mock reviewer: reads the machine-readable header of the prompt ($1) and writes a result
// to $2, shaped by MOCK_MODE. It logs each invocation so tests can count them.
const MOCK = String.raw`
import json, os, re, subprocess, sys, time
prompt, out = sys.argv[1], sys.argv[2]
text = open(prompt).read()
field = lambda k: re.search(r"^" + k + r": (\S+)$", text, re.M).group(1)
mode = os.environ.get("MOCK_MODE", "pass")
with open(os.environ["MOCK_LOG"], "a") as log:
    log.write(mode + "\n")
finding = lambda blocking, category="correctness": {
    "id": "R%s-%s1" % (field("REVIEW_NUMBER"), "B" if blocking else "N"),
    "severity": "high" if blocking else "low", "blocking": blocking, "category": category,
    "title": "fixture finding", "file": "notes.md", "line": 1,
    "evidence": "observed in the fixture", "reproduction": "cat notes.md", "recommendation": "fix it"}
result = {"run_id": field("RUN_ID"), "review_number": int(field("REVIEW_NUMBER")),
          "base_commit": field("BASE_COMMIT"), "candidate_commit": field("CANDIDATE_COMMIT"),
          "verdict": "PASS", "summary": "fixture review", "findings": [],
          "missing_evidence": [], "deferred": []}
if mode == "blocked":
    result.update(verdict="BLOCKED", findings=[finding(True)])
elif mode == "pass-with-deferred":
    result.update(findings=[finding(False, "maintainability")], deferred=["tidy notes.md"])
elif mode == "contradictory":
    result.update(verdict="PASS", findings=[finding(True)])
elif mode == "style-blocking":
    result.update(verdict="BLOCKED", findings=[finding(True, "style")])
elif mode == "stale":
    result["candidate_commit"] = field("BASE_COMMIT")
elif mode == "schema":
    del result["findings"]
elif mode == "inconclusive":
    result["verdict"] = "INCONCLUSIVE"
if mode == "invalid-json":
    open(out, "w").write("PASS, looks good to me")
elif mode == "fail":
    sys.exit(1)
elif mode == "sleep":
    child = subprocess.Popen(["sleep", "300"])
    open(os.environ["MOCK_PIDS"], "w").write("%d %d" % (os.getpid(), child.pid))
    time.sleep(300)
elif mode == "modify":
    open("notes.md", "a").write("edited by the reviewer\n")
    open(out, "w").write(json.dumps(result))
else:
    open(out, "w").write(json.dumps(result))
`;

type Fixture = { repo: string; tmp: string; base: string; candidate: string };

function git(repo: string, ...args: string[]) {
  const r = spawnSync('git', ['-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid', ...args], {
    cwd: repo,
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function makeFixture(gates: { name: string; command: string }[] = [{ name: 'fixture', command: 'true' }]): Fixture {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-review-'));
  const repo = path.join(tmp, 'repo');
  fs.mkdirSync(path.join(repo, '.agents'), { recursive: true });
  git(repo, 'init', '-q');
  fs.writeFileSync(
    path.join(repo, '.agents/workflow.json'),
    JSON.stringify({ quality_gates: gates, review: { max_reviews: 2, timeout_seconds: 60, requirements: ['REQUIREMENTS.md'] } }),
  );
  fs.writeFileSync(path.join(repo, 'REQUIREMENTS.md'), 'notes.md must list two items.\n');
  fs.writeFileSync(path.join(repo, 'notes.md'), '- one\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'base');
  const base = git(repo, 'rev-parse', 'HEAD');
  fs.appendFileSync(path.join(repo, 'notes.md'), '- two\n');
  git(repo, 'commit', '-q', '-am', 'candidate');
  const candidate = git(repo, 'rev-parse', 'HEAD');
  fs.writeFileSync(path.join(tmp, 'mock.py'), MOCK);
  fs.writeFileSync(path.join(tmp, 'mock.sh'), `#!/usr/bin/env bash\nexec python3 "${path.join(tmp, 'mock.py')}" "$@"\n`, {
    mode: 0o755,
  });
  return { repo, tmp, base, candidate };
}

const fixtures: Fixture[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) fs.rmSync(f.tmp, { recursive: true, force: true });
});

function setup(gates?: { name: string; command: string }[]) {
  const f = makeFixture(gates);
  fixtures.push(f);
  return f;
}

function run(f: Fixture, args: string[], env: Record<string, string> = {}) {
  const r = spawnSync('bash', [SCRIPT, ...args], {
    cwd: f.repo,
    encoding: 'utf8',
    env: {
      ...process.env,
      AGENT_REVIEW_REVIEWER: path.join(f.tmp, 'mock.sh'),
      MOCK_LOG: path.join(f.tmp, 'invocations.log'),
      MOCK_PIDS: path.join(f.tmp, 'pids'),
      ...env,
    },
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

const invocations = (f: Fixture) =>
  fs.existsSync(path.join(f.tmp, 'invocations.log'))
    ? fs.readFileSync(path.join(f.tmp, 'invocations.log'), 'utf8').trim().split('\n')
    : [];

function startWithGates(f: Fixture, feature = 'demo') {
  const started = run(f, ['start', feature]);
  expect(started.code).toBe(0);
  const runId = started.stdout.trim();
  expect(run(f, ['gates', runId]).code).toBe(0);
  return runId;
}

const review = (f: Fixture, runId: string, mode: string, extra: Record<string, string> = {}) =>
  run(f, ['review', runId, '--base', f.base], { MOCK_MODE: mode, ...extra });

const status = (f: Fixture, runId: string) => JSON.parse(run(f, ['status', runId]).stdout);

describe('agent-review.sh', () => {
  test('a valid PASS for the exact candidate passes, closes the run and keeps the logs', () => {
    const f = setup();
    const runId = startWithGates(f);
    const r = review(f, runId, 'pass-with-deferred');
    expect(r.stderr).toBe('');
    expect(r.code).toBe(PASS);
    expect(r.stdout).toMatch(/verdict: PASS/);
    const s = status(f, runId);
    expect(s.status).toBe('passed');
    expect(s.reviews).toHaveLength(1);
    expect(s.reviews[0]).toMatchObject({ number: 1, base: f.base, candidate: f.candidate, outcome: 'PASS' });
    const prompt = fs.readFileSync(s.reviews[0].prompt_file, 'utf8');
    expect(prompt).toContain(`git diff ${f.base}..${f.candidate}`);
    expect(prompt).toContain('REQUIREMENTS.md');
    expect(prompt).toMatch(/fixture.*exit 0/);
    expect(fs.existsSync(s.reviews[0].result_file)).toBe(true);
    expect(fs.existsSync(s.reviews[0].log_file)).toBe(true);
  });

  test('a blocking finding returns BLOCKED and leaves the run open for one fix and re-review', () => {
    const f = setup();
    const runId = startWithGates(f);
    const r = review(f, runId, 'blocked');
    expect(r.code).toBe(BLOCKED);
    expect(r.stdout).toMatch(/R1-B1 \[high, blocking\] notes\.md:1/);
    expect(status(f, runId).status).toBe('open');
  });

  test.each([
    ['output that is not JSON', 'invalid-json'],
    ['output that violates the schema', 'schema'],
    ['a stale candidate commit', 'stale'],
    ['PASS with a blocking finding', 'contradictory'],
    ['a blocking style finding', 'style-blocking'],
    ['an INCONCLUSIVE verdict', 'inconclusive'],
    ['a reviewer that exits non-zero', 'fail'],
  ])('%s is INCONCLUSIVE, never PASS', (_label, mode) => {
    const f = setup();
    const runId = startWithGates(f);
    const r = review(f, runId, mode);
    expect(r.code).toBe(INCONCLUSIVE);
    expect(r.stdout).not.toMatch(/verdict: PASS/);
    expect(status(f, runId).reviews[0].outcome).toBe('INCONCLUSIVE');
  });

  test('a reviewer that exceeds the time limit is killed and the review is INCONCLUSIVE', () => {
    const f = setup();
    const runId = startWithGates(f);
    const started = Date.now();
    const r = review(f, runId, 'sleep', { AGENT_REVIEW_TIMEOUT: '2' });
    expect(Date.now() - started).toBeLessThan(20_000);
    expect(r.code).toBe(INCONCLUSIVE);
    expect(r.stderr + r.stdout).toMatch(/timed out after 2s/);
    const pids = fs.readFileSync(path.join(f.tmp, 'pids'), 'utf8').split(' ').map(Number);
    for (const pid of pids) expect(() => process.kill(pid, 0)).toThrow();
  });

  test('a reviewer that changes the repository makes the review INCONCLUSIVE', () => {
    const f = setup();
    const runId = startWithGates(f);
    const r = review(f, runId, 'modify');
    expect(r.code).toBe(INCONCLUSIVE);
    expect(r.stderr + r.stdout).toMatch(/repository changed during review/);
  });

  test('the limit of two reviewer invocations is persisted and cannot be bypassed', () => {
    const f = setup();
    const runId = startWithGates(f);
    expect(review(f, runId, 'fail').code).toBe(INCONCLUSIVE); // failures count too
    expect(review(f, runId, 'blocked').code).toBe(BLOCKED);
    const third = review(f, runId, 'pass');
    expect(third.code).toBe(REFUSED);
    expect(third.stderr).toMatch(/review limit/);
    expect(invocations(f)).toEqual(['fail', 'blocked']);
    expect(status(f, runId).status).toBe('needs-human');
    // No way around it without a human: a new run for the same feature, closing, or resolving non-interactively.
    expect(run(f, ['start', 'demo']).code).toBe(REFUSED);
    expect(run(f, ['close', runId, '--reason', 'try again']).code).toBe(REFUSED);
    expect(run(f, ['resolve', runId]).code).toBe(REFUSED);
  });

  test('a review needs a clean tree at the candidate and passing gates for that commit', () => {
    const f = setup();
    const runId = run(f, ['start', 'demo']).stdout.trim();
    const noGates = review(f, runId, 'pass');
    expect(noGates.code).toBe(REFUSED);
    expect(noGates.stderr).toMatch(/quality gates/);
    expect(run(f, ['gates', runId]).code).toBe(0);
    fs.appendFileSync(path.join(f.repo, 'notes.md'), 'uncommitted\n');
    const dirty = review(f, runId, 'pass');
    expect(dirty.code).toBe(REFUSED);
    expect(dirty.stderr).toMatch(/not clean/);
    expect(invocations(f)).toEqual([]);
  });

  test('failing quality gates are recorded and block the review', () => {
    const f = setup([{ name: 'broken', command: 'echo gate output; exit 7' }]);
    const runId = run(f, ['start', 'demo']).stdout.trim();
    const gates = run(f, ['gates', runId]);
    expect(gates.code).toBe(1);
    expect(gates.stdout).toMatch(/broken: exit 7/);
    expect(review(f, runId, 'pass').code).toBe(REFUSED);
    expect(invocations(f)).toEqual([]);
  });

  test('a second agent cannot review the same working tree while a review holds the lock', () => {
    const f = setup();
    const runId = startWithGates(f);
    const gitDir = git(f.repo, 'rev-parse', '--absolute-git-dir');
    fs.mkdirSync(path.join(gitDir, 'agent-review.lock'));
    fs.writeFileSync(path.join(gitDir, 'agent-review.lock', 'pid'), String(process.pid));
    const r = review(f, runId, 'pass');
    expect(r.code).toBe(REFUSED);
    expect(r.stderr).toMatch(/another agent/);
    expect(invocations(f)).toEqual([]);
  });
});
