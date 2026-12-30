import { UserFacingError } from '@/errors';

import { writeExport } from '../saveShare';

// In-memory stand-in for the native file system, with injectable write and delete failures.
const mockFiles = new Map<string, Uint8Array>();
const mockFaults: { write: Error | null; delete: Error | null } = { write: null, delete: null };

jest.mock('expo-file-system', () => {
  type MockParent = { uri: string };
  class Directory {
    uri: string;
    constructor(parent: MockParent, name: string) {
      this.uri = `${parent.uri}/${name}`;
    }
    get exists() {
      return true;
    }
    create() {}
  }
  class File {
    uri: string;
    constructor(parent: MockParent, name: string) {
      this.uri = `${parent.uri}/${name}`;
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    create() {
      if (mockFiles.has(this.uri)) throw new Error(`File already exists: ${this.uri}`);
      mockFiles.set(this.uri, new Uint8Array());
    }
    async write(bytes: Uint8Array) {
      if (mockFaults.write) {
        mockFiles.set(this.uri, bytes.slice(0, 1)); // partial write, then failure
        throw mockFaults.write;
      }
      mockFiles.set(this.uri, bytes);
    }
    delete() {
      if (mockFaults.delete) throw mockFaults.delete;
      mockFiles.delete(this.uri);
    }
  }
  return { Directory, File, Paths: { cache: { uri: 'file:///cache' } } };
});
jest.mock('expo-media-library', () => ({}));
jest.mock('expo-sharing', () => ({}));

const BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

beforeEach(() => {
  mockFiles.clear();
  mockFaults.write = null;
  mockFaults.delete = null;
});

test('a successful export is written in full to a new cache file', async () => {
  const file = await writeExport(BYTES, 'png');
  expect(file.uri).toMatch(/^file:\/\/\/cache\/exports\/poster-.+\.png$/);
  expect(mockFiles.get(file.uri)).toEqual(BYTES);
});

test('back-to-back exports never collide on a file name', async () => {
  const a = await writeExport(BYTES, 'jpeg');
  const b = await writeExport(BYTES, 'jpeg');
  expect(a.uri).not.toBe(b.uri);
  expect(mockFiles.size).toBe(2);
});

test('a failed write removes its partial file, keeps earlier exports and reports the original error', async () => {
  const earlier = await writeExport(BYTES, 'png');
  const enospc = new Error('ENOSPC: no space left on device');
  mockFaults.write = enospc;

  const failure = writeExport(BYTES, 'png');
  await expect(failure).rejects.toThrow(UserFacingError);
  await expect(failure).rejects.toMatchObject({
    message: 'The poster could not be saved. Check free storage and try again.',
    cause: enospc,
  });
  expect([...mockFiles.keys()]).toEqual([earlier.uri]);
  expect(mockFiles.get(earlier.uri)).toEqual(BYTES);
});

test('if cleanup itself fails, the original write error is still the one reported', async () => {
  const enospc = new Error('ENOSPC');
  mockFaults.write = enospc;
  mockFaults.delete = new Error('EBUSY');
  await expect(writeExport(BYTES, 'jpeg')).rejects.toMatchObject({ cause: enospc });
});
