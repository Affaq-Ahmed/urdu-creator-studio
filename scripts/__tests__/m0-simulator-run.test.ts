/**
 * R2-B2 regression tests for scripts/m0-simulator-run.sh: the real script runs against stubbed
 * `xcrun`/`sips` and a scripted fake app that speaks the lab command protocol.
 */
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const SCRIPT = process.env.M0_RUNNER_SCRIPT ?? path.resolve(__dirname, '../m0-simulator-run.sh');
const EXPORT_STEPS = 18; // D2 ×7, D3 ×2, D4 ×2, D5 ×2, D6 ×3, D7, D11

type Command = Record<string, unknown> & { id: string };
type Reply =
  | 'ignore'
  | { state: 'done' | 'failed'; error?: string; reuseExportOf?: number; noExport?: boolean; ackPreviousId?: boolean };

function writeStub(file: string, body: string) {
  fs.writeFileSync(file, `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
}

async function runWithFakeApp(reply: (cmd: Command, n: number) => Reply) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm0-runner-'));
  const [bin, container, photos, out] = ['bin', 'container', 'photos', 'out'].map((d) => path.join(tmp, d));
  const lab = path.join(container, 'Documents/m0-lab');
  const exportsDir = path.join(container, 'Library/Caches/exports');
  for (const d of [bin, lab, exportsDir, photos]) fs.mkdirSync(d, { recursive: true });
  writeStub(
    path.join(bin, 'xcrun'),
    `case "$2" in
  list) echo '{"devices":{"com.apple.CoreSimulator.SimRuntime.iOS-27-0":[{"udid":"U-1","name":"Fake Sim","state":"Booted","isAvailable":true,"deviceTypeIdentifier":"com.apple.CoreSimulator.SimDeviceType.iPhone-18-Pro-Max"}]}}' ;;
  get_app_container) echo "${container}" ;;
  io) : > "\${@: -1}" ;;
  *) exit 1 ;;
esac`,
  );
  // Fake files hold their pixel size as text, e.g. "1080x1920".
  writeStub(
    path.join(bin, 'sips'),
    `f="\${@: -1}"; IFS=x read -r w h < "$f"; echo "$f"; echo "  pixelWidth: $w"; echo "  pixelHeight: $h"`,
  );
  fs.writeFileSync(path.join(photos, 'portrait.jpg'), '3024x4032');
  fs.writeFileSync(path.join(photos, 'landscape.jpg'), '4032x3024');
  fs.writeFileSync(path.join(photos, 'panorama.jpg'), '10000x1800');

  const exportsByCommand = new Map<number, string>();
  let n = 0;
  let previousId = 'none';
  const app = setInterval(() => {
    const commandFile = path.join(lab, 'command.json');
    if (!fs.existsSync(commandFile)) return;
    const cmd = JSON.parse(fs.readFileSync(commandFile, 'utf8')) as Command;
    fs.unlinkSync(commandFile);
    n += 1;
    const r = reply(cmd, n);
    const id = cmd.id;
    if (r === 'ignore') {
      previousId = id;
      return;
    }
    let exported: string | undefined;
    if (r.reuseExportOf) exported = exportsByCommand.get(r.reuseExportOf);
    else if (r.state === 'done' && !r.noExport && /^(export-|stress)/.test(String(cmd.run ?? ''))) {
      exported = path.join(exportsDir, `poster-${n}.png`);
      fs.writeFileSync(exported, '1080x1920');
      exportsByCommand.set(n, exported);
    }
    const ack = {
      protocol: 2,
      commandId: r.ackPreviousId ? previousId : id,
      state: r.state,
      error: r.error ?? null,
      result: r.state === 'done' ? { export: exported ? { uri: `file://${exported}`, format: 'png', summary: 'PNG 1080x1920' } : null } : null,
      lab: { direction: 'rtl', overflows: false, photo: null },
      at: Date.now(),
    };
    fs.writeFileSync(path.join(lab, 'status.json'), JSON.stringify(ack));
    previousId = id;
  }, 20);

  const result = await new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve) => {
    const child = spawn('bash', [SCRIPT, 'booted', out, photos], {
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, M0_STEP_TIMEOUT: '2', M0_STRESS_TIMEOUT: '2', M0_SETTLE_SECONDS: '0' },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
  clearInterval(app);
  const copied = fs.existsSync(path.join(out, 'exports')) ? fs.readdirSync(path.join(out, 'exports')).sort() : [];
  const leftover = fs.existsSync(path.join(lab, 'command.json'));
  fs.rmSync(tmp, { recursive: true, force: true });
  return { ...result, copied, leftover };
}

jest.setTimeout(90_000);

test('a complete run passes and copies one fresh export per export step', async () => {
  const r = await runWithFakeApp(() => ({ state: 'done' }));
  expect(r.stderr).toBe('');
  expect(r.code).toBe(0);
  expect(r.copied).toHaveLength(EXPORT_STEPS);
  expect(r.copied).toContain('D2-sample1-nastaliq.png');
  expect(r.leftover).toBe(false);
});

test('a never-acknowledged step fails the run at its timeout and no artifact is copied for it', async () => {
  // Step 1 is the reset, 2 exports D2 sample 0, 3 (D2 sample 1) is never acknowledged.
  const r = await runWithFakeApp((_, n) => (n === 3 ? 'ignore' : { state: 'done' }));
  expect(r.code).not.toBe(0);
  expect(r.stderr).toMatch(/D2-sample1-nastaliq.*timeout/);
  expect(r.copied).toEqual(['D2-sample0-nastaliq.png']);
  expect(r.leftover).toBe(false);
});

test('an acknowledgement of an earlier command never satisfies a new one', async () => {
  const r = await runWithFakeApp((_, n) => (n === 3 ? { state: 'done', ackPreviousId: true } : { state: 'done' }));
  expect(r.code).not.toBe(0);
  expect(r.stderr).toMatch(/D2-sample1-nastaliq.*timeout/);
  expect(r.copied).toEqual(['D2-sample0-nastaliq.png']);
});

test('a previous export file never satisfies a new command', async () => {
  const r = await runWithFakeApp((_, n) => (n === 3 ? { state: 'done', reuseExportOf: 2 } : { state: 'done' }));
  expect(r.code).not.toBe(0);
  expect(r.stderr).toMatch(/D2-sample1-nastaliq.*(stale|already)/);
  expect(r.copied).toEqual(['D2-sample0-nastaliq.png']);
});

test('an export step acknowledged without an export fails', async () => {
  const r = await runWithFakeApp((_, n) => (n === 2 ? { state: 'done', noExport: true } : { state: 'done' }));
  expect(r.code).not.toBe(0);
  expect(r.stderr).toMatch(/D2-sample0-nastaliq.*no export/);
  expect(r.copied).toEqual([]);
});

test('a failed command (e.g. a photo import error) fails the run with its error', async () => {
  const r = await runWithFakeApp((cmd) =>
    cmd.photo ? { state: 'failed', error: 'This photo could not be opened. Try a JPEG or PNG image.' } : { state: 'done' },
  );
  expect(r.code).not.toBe(0);
  expect(r.stderr).toMatch(/D6-portrait.*could not be opened/);
  expect(r.copied).not.toContain('D6-portrait.png');
});
