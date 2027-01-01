import {
  createLabAutomation,
  isFixturePhotoUri,
  labAutomationEnabled,
  parseLabCommand,
  runLabCommand,
  type LabAck,
  type LabCommandOps,
} from '../automation';

const FIXTURES = 'file:///data/Documents/m0-lab/photos/';
const NOW = 1_000_000;
const EXPORT = { uri: 'file:///data/Library/Caches/exports/poster-1.png', format: 'png' as const, summary: 'PNG 1080x1920' };

const command = (fields: Record<string, unknown>) => JSON.stringify({ id: 'run-1', expiresAt: NOW + 60_000, ...fields });

function fakeOps(overrides: Partial<LabCommandOps> = {}): jest.Mocked<LabCommandOps> {
  return {
    apply: jest.fn(async () => {}),
    importPhoto: jest.fn(async () => ({ ok: true as const })),
    runAction: jest.fn(async () => ({ ok: true as const, export: EXPORT })),
    snapshot: jest.fn(() => ({ direction: 'rtl' })),
    ...overrides,
  } as jest.Mocked<LabCommandOps>;
}

/** An in-memory command file: `consume` deletes it, as the app must. */
function fakeIo(initial: string | null) {
  let text = initial;
  const acks: LabAck[] = [];
  return {
    acks,
    put: (t: string) => (text = t),
    read: jest.fn(() => text),
    consume: jest.fn(() => {
      text = null;
      return true;
    }),
    writeAck: jest.fn(async (ack: LabAck) => {
      acks.push(ack);
    }),
  };
}

function automationWith(io: ReturnType<typeof fakeIo>, ops: LabCommandOps, enabled = true) {
  return createLabAutomation({ enabled, io, ops, isReady: () => true, fixtureDirUri: FIXTURES, now: () => NOW });
}

describe('R2-B1: automation is a test-build opt-in', () => {
  const saved = process.env.EXPO_PUBLIC_M0_LAB_AUTOMATION;
  afterEach(() => {
    if (saved === undefined) delete process.env.EXPO_PUBLIC_M0_LAB_AUTOMATION;
    else process.env.EXPO_PUBLIC_M0_LAB_AUTOMATION = saved;
  });

  test('off unless the build sets EXPO_PUBLIC_M0_LAB_AUTOMATION=1', () => {
    delete process.env.EXPO_PUBLIC_M0_LAB_AUTOMATION;
    expect(labAutomationEnabled()).toBe(false);
    for (const value of ['', '0', 'true', 'yes', ' 1']) {
      process.env.EXPO_PUBLIC_M0_LAB_AUTOMATION = value;
      expect(labAutomationEnabled()).toBe(false);
    }
    process.env.EXPO_PUBLIC_M0_LAB_AUTOMATION = '1';
    expect(labAutomationEnabled()).toBe(true);
  });

  test('a disabled automation never polls, reads or consumes commands, writes status or acts', async () => {
    jest.useFakeTimers();
    try {
      const io = fakeIo(command({ run: 'export-png' }));
      const ops = fakeOps();
      const automation = automationWith(io, ops, false);
      const stop = automation.start();
      jest.advanceTimersByTime(10_000);
      await automation.tick();
      stop();
      expect(jest.getTimerCount()).toBe(0);
      expect(io.read).not.toHaveBeenCalled();
      expect(io.consume).not.toHaveBeenCalled();
      expect(io.writeAck).not.toHaveBeenCalled();
      expect(ops.apply).not.toHaveBeenCalled();
      expect(ops.runAction).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  test('an accepted command file is consumed before it runs, so it cannot replay', async () => {
    const io = fakeIo(command({ sample: '1', run: 'export-png' }));
    const ops = fakeOps();
    const automation = automationWith(io, ops);
    await automation.tick();
    await automation.tick();
    expect(io.consume).toHaveBeenCalledTimes(1);
    expect(ops.runAction).toHaveBeenCalledTimes(1);
    // The same id written again (e.g. left behind by an unclean stop) is refused.
    io.put(command({ sample: '1', run: 'export-png' }));
    await automation.tick();
    expect(ops.runAction).toHaveBeenCalledTimes(1);
    expect(io.acks.at(-1)).toMatchObject({ commandId: 'run-1', state: 'rejected', error: expect.stringMatching(/already/) });
  });

  test('expired, unidentified, malformed or unknown-action commands are rejected, never executed', async () => {
    const cases: [string, RegExp][] = [
      [JSON.stringify({ id: 'old', expiresAt: NOW - 1, run: 'export-png' }), /expired/],
      [JSON.stringify({ expiresAt: NOW + 1000, run: 'export-png' }), /id/],
      [JSON.stringify({ id: 'x', run: 'export-png' }), /expiresAt/],
      ['{oops', /malformed/],
      [command({ run: 'rm -rf' }), /action/],
      [command({ photo: 'https://example.com/a.jpg' }), /photo/],
    ];
    for (const [text, reason] of cases) {
      const io = fakeIo(text);
      const ops = fakeOps();
      await automationWith(io, ops).tick();
      expect(io.consume).toHaveBeenCalledTimes(1);
      expect(ops.apply).not.toHaveBeenCalled();
      expect(ops.runAction).not.toHaveBeenCalled();
      expect(io.acks).toEqual([expect.objectContaining({ state: 'rejected', error: expect.stringMatching(reason) })]);
    }
  });

  test('photo imports are restricted to the runner fixture folder', async () => {
    expect(isFixturePhotoUri(`${FIXTURES}portrait.jpg`, FIXTURES)).toBe(true);
    expect(isFixturePhotoUri('file:///data/Documents/secret.jpg', FIXTURES)).toBe(false);
    expect(isFixturePhotoUri(`${FIXTURES}../secret.jpg`, FIXTURES)).toBe(false);
    expect(isFixturePhotoUri(`${FIXTURES}%2e%2e/secret.jpg`, FIXTURES)).toBe(false);
    expect(isFixturePhotoUri(`${FIXTURES}sub/a.jpg`, FIXTURES)).toBe(false);
    expect(isFixturePhotoUri('file:///data/Documents/m0-lab/photosX/a.jpg', FIXTURES)).toBe(false);

    const ops = fakeOps();
    const parsed = parseLabCommand(command({ photo: 'file:///data/Documents/secret.jpg', run: 'export-png' }), NOW);
    if (!parsed.ok) throw new Error(parsed.reason);
    const ack = await runLabCommand(parsed.command, ops, FIXTURES, () => NOW);
    expect(ack).toMatchObject({ state: 'failed', error: expect.stringMatching(/fixture/) });
    expect(ops.importPhoto).not.toHaveBeenCalled();
    expect(ops.runAction).not.toHaveBeenCalled();
  });
});

describe('R2-B2: command execution fails closed', () => {
  const parse = (fields: Record<string, unknown>) => {
    const parsed = parseLabCommand(command(fields), NOW);
    if (!parsed.ok) throw new Error(parsed.reason);
    return parsed.command;
  };

  test('a failed photo import fails the command and skips the dependent export', async () => {
    const ops = fakeOps({
      importPhoto: jest.fn(async () => ({ ok: false as const, error: 'This photo could not be opened. Try a JPEG or PNG image.' })),
    });
    const ack = await runLabCommand(parse({ photo: `${FIXTURES}portrait.jpg`, pw: '3024', ph: '4032', run: 'export-png' }), ops, FIXTURES, () => NOW);
    expect(ack).toMatchObject({ commandId: 'run-1', state: 'failed', error: expect.stringMatching(/could not be opened/), result: null });
    expect(ops.runAction).not.toHaveBeenCalled();
  });

  test('an export action that produced no export of its own fails', async () => {
    const ops = fakeOps({ runAction: jest.fn(async () => ({ ok: true as const })) });
    for (const run of ['export-png', 'export-jpeg', 'stress']) {
      const ack = await runLabCommand(parse({ run }), ops, FIXTURES, () => NOW);
      expect(ack).toMatchObject({ state: 'failed', error: expect.stringMatching(/no export/) });
    }
  });

  test('an action error is propagated, not reported as success', async () => {
    const ops = fakeOps({ runAction: jest.fn(async () => ({ ok: false as const, error: 'Export a poster first.' })) });
    expect(await runLabCommand(parse({ run: 'save' }), ops, FIXTURES, () => NOW)).toMatchObject({
      state: 'failed',
      error: 'Export a poster first.',
    });
    const throwing = fakeOps({ apply: jest.fn(async () => Promise.reject(new Error('boom'))) });
    expect(await runLabCommand(parse({ run: 'export-png' }), throwing, FIXTURES, () => NOW)).toMatchObject({
      state: 'failed',
      error: expect.stringMatching(/boom/),
    });
  });

  test('a successful export acknowledges the export produced by that command', async () => {
    const ops = fakeOps();
    const ack = await runLabCommand(parse({ sample: '6', run: 'export-png' }), ops, FIXTURES, () => NOW);
    expect(ack).toEqual({
      protocol: 2,
      commandId: 'run-1',
      state: 'done',
      error: null,
      result: { export: EXPORT },
      lab: { direction: 'rtl' },
      at: NOW,
    });
    expect(ops.apply).toHaveBeenCalledWith(expect.objectContaining({ sampleIndex: 6, action: 'export-png' }));
  });

  test('the controller acknowledges running, then the final state, both correlated by id', async () => {
    const io = fakeIo(command({ run: 'export-png' }));
    await automationWith(io, fakeOps()).tick();
    expect(io.acks.map((a) => [a.commandId, a.state])).toEqual([
      ['run-1', 'running'],
      ['run-1', 'done'],
    ]);
  });
});

describe('R2-B2 closure: fault probes', () => {
  test('a command file that cannot be consumed is rejected, never executed, and does not replay after a restart', async () => {
    // Codex probe: File.delete() fails with EACCES and leaves the unexpired command in place.
    const io = fakeIo(command({ sample: '0', run: 'export-png' }));
    io.consume.mockImplementation(() => false);
    const ops = fakeOps();
    await automationWith(io, ops).tick();
    // A fresh controller (an app restart) finds the same file again.
    await automationWith(io, ops).tick();
    expect(ops.apply).not.toHaveBeenCalled();
    expect(ops.runAction).not.toHaveBeenCalled();
    expect(io.acks.map((a) => a.state)).toEqual(['rejected', 'rejected']);
    expect(io.acks.every((a) => /could not be consumed/.test(a.error ?? ''))).toBe(true);
    expect(io.acks.some((a) => a.state === 'done')).toBe(false);
  });

  test.each([
    ['an object photo', { photo: { uri: `${FIXTURES}portrait.jpg` } }],
    ['an array photo', { photo: [`${FIXTURES}portrait.jpg`] }],
    ['a null photo', { photo: null }],
    ['a boolean photo', { photo: true }],
    ['a non-numeric photo width', { photo: `${FIXTURES}portrait.jpg`, pw: 'wide', ph: '4032' }],
    ['a negative photo height', { photo: `${FIXTURES}portrait.jpg`, pw: '3024', ph: '-1' }],
  ])('%s is rejected before any action runs', async (_label, fields) => {
    // Codex probe: a non-scalar photo was dropped, the import skipped and the export reported done.
    const io = fakeIo(command({ ...fields, run: 'export-png' }));
    const ops = fakeOps();
    await automationWith(io, ops).tick();
    expect(io.acks).toHaveLength(1);
    expect(io.acks[0]).toMatchObject({ commandId: 'run-1', state: 'rejected', result: null });
    expect(io.acks[0].error).toMatch(/photo|pw|ph/);
    expect(ops.apply).not.toHaveBeenCalled();
    expect(ops.importPhoto).not.toHaveBeenCalled();
    expect(ops.runAction).not.toHaveBeenCalled();
  });

  test('a run field of an unsupported type is rejected', async () => {
    const io = fakeIo(command({ run: ['export-png'] }));
    const ops = fakeOps();
    await automationWith(io, ops).tick();
    expect(io.acks[0]).toMatchObject({ state: 'rejected' });
    expect(io.acks[0].error).toMatch(/run/);
    expect(ops.runAction).not.toHaveBeenCalled();
  });
});
