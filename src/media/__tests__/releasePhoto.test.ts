import { releasePhoto } from '../releasePhoto';

const mockDeleted: string[] = [];
let mockDeleteFails = false;

jest.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///data/app/cache/' } },
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    get exists() {
      return true;
    }
    delete() {
      if (mockDeleteFails) throw new Error('busy');
      mockDeleted.push(this.uri);
    }
  },
}));

beforeEach(() => {
  mockDeleted.length = 0;
  mockDeleteFails = false;
});

const image = () => ({ dispose: jest.fn() });

test('disposes the image and deletes the app-owned cache copy', () => {
  const img = image();
  releasePhoto('file:///data/app/cache/ImageManipulator/a.jpg', img as never);
  expect(img.dispose).toHaveBeenCalledTimes(1);
  expect(mockDeleted).toEqual(['file:///data/app/cache/ImageManipulator/a.jpg']);
});

test('never deletes a file outside the app cache (gallery originals stay untouched)', () => {
  const img = image();
  releasePhoto('file:///storage/emulated/0/DCIM/a.jpg', img as never);
  releasePhoto('content://media/external/images/1', img as never);
  expect(mockDeleted).toEqual([]);
  expect(img.dispose).toHaveBeenCalledTimes(2);
});

test('a failed delete is not an error (the OS may purge its cache anyway)', () => {
  mockDeleteFails = true;
  expect(() => releasePhoto('file:///data/app/cache/a.jpg', image() as never)).not.toThrow();
});
