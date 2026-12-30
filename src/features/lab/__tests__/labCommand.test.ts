import { parseLabCommand } from '../labCommand';

test('a command file is a flat JSON object of link parameters, values stringified', () => {
  expect(parseLabCommand('{"nonce": 3, "sample": 6, "run": "export-png"}')).toEqual({
    nonce: '3',
    sample: '6',
    run: 'export-png',
  });
});

test('a command without a nonce is ignored, so a stale file cannot re-trigger actions', () => {
  expect(parseLabCommand('{"sample": 6}')).toBeNull();
});

test('malformed or non-object JSON is ignored', () => {
  expect(parseLabCommand('{oops')).toBeNull();
  expect(parseLabCommand('[1,2]')).toBeNull();
  expect(parseLabCommand('null')).toBeNull();
  expect(parseLabCommand('{"nonce": "1", "sample": {"x": 1}}')).toEqual({ nonce: '1' });
});
