/**
 * M0 lab automation, for test builds only. A test build is bundled with
 * EXPO_PUBLIC_M0_LAB_AUTOMATION=1 (inlined at bundle time, so it also works for a
 * Release-configured simulator binary). Every other build, including ordinary
 * production builds, compiles the gate to `false`: nothing polls, reads, consumes or
 * writes the command files.
 *
 * Protocol 2 (scripts/m0-simulator-run.sh is the client):
 * - The runner writes `Documents/m0-lab/command.json`: `{ id, expiresAt, ...link params }`.
 * - The app deletes the file before acting and runs nothing if the delete fails, so a file
 *   is executed at most once, across restarts too. It refuses expired, malformed
 *   (including non-string fields and bad photo sizes), repeated or unknown commands, and
 *   imports photos only from `Documents/m0-lab/photos/`.
 * - It acknowledges in `status.json`, correlated by `commandId`: `running`, then `done`,
 *   `failed` or `rejected`. A `done` export command carries the export that this command
 *   produced; a failed step stops the command (a failed import never reaches the export).
 *
 * Pure logic only (no Expo imports) so it can be tested in Jest; file I/O is in labCommand.ts.
 */
import { parseLabLink, type LabAction, type LabLink } from './labLink';

export function labAutomationEnabled(flag: string | undefined = process.env.EXPO_PUBLIC_M0_LAB_AUTOMATION): boolean {
  return flag === '1';
}

export type ExportRef = { uri: string; format: 'png' | 'jpeg'; summary: string };
export type Outcome = { ok: true; export?: ExportRef } | { ok: false; error: string };
export type LabPhoto = NonNullable<LabLink['photo']>;

export type LabCommand = { id: string; expiresAt: number; link: LabLink };

export type LabAck = {
  protocol: 2;
  commandId: string | null;
  state: 'running' | 'done' | 'failed' | 'rejected';
  error: string | null;
  result: { export: ExportRef | null } | null;
  lab?: Record<string, unknown>;
  at: number;
};

export type LabCommandOps = {
  /** Apply sample/text/font/alignment/direction and wait until the scene has rendered. */
  apply(link: LabLink): Promise<void>;
  importPhoto(photo: LabPhoto): Promise<Outcome>;
  runAction(action: LabAction): Promise<Outcome>;
  snapshot?(): Record<string, unknown>;
};

const ID_PATTERN = /^[A-Za-z0-9._:-]{1,100}$/;
const EXPORT_ACTIONS: readonly LabAction[] = ['export-png', 'export-jpeg', 'stress'];

type Parsed = { ok: true; command: LabCommand } | { ok: false; id: string | null; reason: string };

export function parseLabCommand(text: string, nowMs: number): Parsed {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, id: null, reason: 'malformed command (not JSON)' };
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, id: null, reason: 'malformed command (not an object)' };
  }
  const record = value as Record<string, unknown>;
  const id = typeof record.id === 'string' && ID_PATTERN.test(record.id) ? record.id : null;
  if (!id) return { ok: false, id: null, reason: 'missing or invalid command id' };
  const expiresAt = record.expiresAt;
  if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt)) {
    return { ok: false, id, reason: 'missing expiresAt' };
  }
  if (expiresAt <= nowMs) return { ok: false, id, reason: 'command expired before it was read' };

  const params: Record<string, string> = {};
  for (const [key, v] of Object.entries(record)) {
    if (key === 'id' || key === 'expiresAt') continue;
    if (typeof v !== 'string' && typeof v !== 'number') {
      return { ok: false, id, reason: `field "${key}" has an unsupported type` };
    }
    params[key] = String(v);
  }
  const link = parseLabLink(params);
  if (params.run !== undefined && !link.action) return { ok: false, id, reason: `unknown action "${params.run}"` };
  if (params.photo !== undefined && !link.photo) return { ok: false, id, reason: 'photo must be a local file URI' };
  for (const key of ['pw', 'ph'] as const) {
    if (params.photo !== undefined && params[key] !== undefined && !/^\d+$/.test(params[key])) {
      return { ok: false, id, reason: `photo size ${key} must be a non-negative integer` };
    }
  }
  return { ok: true, command: { id, expiresAt, link } };
}

/** True only for a file directly inside the fixture folder (no subfolders, no dot segments). */
export function isFixturePhotoUri(uri: string, fixtureDirUri: string): boolean {
  const dir = fixtureDirUri.endsWith('/') ? fixtureDirUri : `${fixtureDirUri}/`;
  if (!uri.startsWith(dir)) return false;
  let name: string;
  try {
    name = decodeURIComponent(uri.slice(dir.length));
  } catch {
    return false;
  }
  return name.length > 0 && !name.includes('/') && !name.includes('\\') && name !== '.' && name !== '..';
}

const ack = (
  commandId: string | null,
  state: LabAck['state'],
  at: number,
  extra: Partial<Pick<LabAck, 'error' | 'result' | 'lab'>> = {},
): LabAck => ({ protocol: 2, commandId, state, error: null, result: null, at, ...extra });

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function runLabCommand(
  command: LabCommand,
  ops: LabCommandOps,
  fixtureDirUri: string,
  now: () => number,
): Promise<LabAck> {
  const { id, link } = command;
  const finish = (state: 'done' | 'failed', extra: Partial<Pick<LabAck, 'error' | 'result'>>) =>
    ack(id, state, now(), { ...extra, lab: ops.snapshot?.() });
  try {
    if (link.photo && !isFixturePhotoUri(link.photo.uri, fixtureDirUri)) {
      return finish('failed', { error: 'photo is outside the runner fixture folder' });
    }
    await ops.apply(link);
    if (link.photo) {
      const imported = await ops.importPhoto(link.photo);
      if (!imported.ok) return finish('failed', { error: imported.error });
    }
    if (!link.action) return finish('done', { result: { export: null } });
    const outcome = await ops.runAction(link.action);
    if (!outcome.ok) return finish('failed', { error: outcome.error });
    if (EXPORT_ACTIONS.includes(link.action) && !outcome.export) {
      return finish('failed', { error: `${link.action} reported no export of its own` });
    }
    return finish('done', { result: { export: outcome.export ?? null } });
  } catch (e) {
    return finish('failed', { error: `Unexpected error: ${message(e)}` });
  }
}

export type LabAutomationIo = {
  read(): string | null;
  /** Delete the command file; true only if it is gone. Nothing runs unless this succeeds. */
  consume(): boolean;
  writeAck(ack: LabAck): Promise<void> | void;
};

export function createLabAutomation(options: {
  enabled: boolean;
  io: LabAutomationIo;
  ops: LabCommandOps;
  isReady: () => boolean;
  fixtureDirUri: string;
  now?: () => number;
  intervalMs?: number;
}) {
  const { enabled, io, ops, isReady, fixtureDirUri, now = Date.now, intervalMs = 500 } = options;
  const seen = new Set<string>();
  let running = false;

  async function tick(): Promise<void> {
    if (!enabled || running || !isReady()) return;
    const text = io.read();
    if (text === null) return;
    const consumed = io.consume();
    const parsed = parseLabCommand(text, now());
    if (!consumed) {
      const id = parsed.ok ? parsed.command.id : parsed.id;
      await io.writeAck(ack(id, 'rejected', now(), { error: 'command file could not be consumed; not executed' }));
      return;
    }
    if (!parsed.ok) {
      await io.writeAck(ack(parsed.id, 'rejected', now(), { error: parsed.reason }));
      return;
    }
    const { command } = parsed;
    if (seen.has(command.id)) {
      await io.writeAck(ack(command.id, 'rejected', now(), { error: 'command id already used' }));
      return;
    }
    seen.add(command.id);
    running = true;
    try {
      await io.writeAck(ack(command.id, 'running', now()));
      await io.writeAck(await runLabCommand(command, ops, fixtureDirUri, now));
    } finally {
      running = false;
    }
  }

  function start(): () => void {
    if (!enabled) return () => {};
    const timer = setInterval(() => void tick(), intervalMs);
    return () => clearInterval(timer);
  }

  return { start, tick };
}
