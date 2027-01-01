import { labCommandIo } from '../labCommand';

// In-memory stand-in for expo-file-system's File/Directory; `mockDeleteError` makes delete() fail.
const mockFiles = new Map<string, string>();
let mockDeleteError: Error | null = null;

jest.mock('expo-file-system', () => {
  const join = (parent: { uri: string } | string, name: string) =>
    `${typeof parent === 'string' ? parent : parent.uri}${name}`;
  class Directory {
    uri: string;
    constructor(parent: { uri: string } | string, name: string) {
      this.uri = `${join(parent, name)}/`;
    }
    get exists() {
      return true;
    }
  }
  class File {
    uri: string;
    constructor(parent: { uri: string } | string, name: string) {
      this.uri = join(parent, name);
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    textSync() {
      return mockFiles.get(this.uri) ?? '';
    }
    delete() {
      if (mockDeleteError) throw mockDeleteError;
      mockFiles.delete(this.uri);
    }
    create() {
      mockFiles.set(this.uri, '');
    }
    write(text: string) {
      mockFiles.set(this.uri, text);
    }
  }
  return { Directory, File, Paths: { document: 'file:///docs/' } };
});

const COMMAND = 'file:///docs/m0-lab/command.json';

beforeEach(() => {
  mockFiles.clear();
  mockDeleteError = null;
});

test('consume reports success only when the command file is gone', () => {
  mockFiles.set(COMMAND, '{}');
  expect(labCommandIo.consume()).toBe(true);
  expect(mockFiles.has(COMMAND)).toBe(false);
});

test('consume reports failure when the file cannot be deleted (EACCES), so the command is not run', () => {
  mockFiles.set(COMMAND, '{}');
  mockDeleteError = Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' });
  expect(labCommandIo.consume()).toBe(false);
  expect(mockFiles.has(COMMAND)).toBe(true);
});
