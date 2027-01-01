import { parseLabLink } from '../labLink';

test('a full automation link selects sample, font, alignment, direction, photo and an action', () => {
  expect(
    parseLabLink({
      sample: '6',
      font: 'noto-sans',
      align: 'left',
      dir: 'ltr',
      photo: 'file:///data/Documents/m0/portrait.jpg',
      pw: '3024',
      ph: '4032',
      run: 'export-png',
      nonce: '7',
    }),
  ).toEqual({
    sampleIndex: 6,
    fontId: 'noto-sans',
    align: 'left',
    direction: 'ltr',
    photo: { uri: 'file:///data/Documents/m0/portrait.jpg', width: 3024, height: 4032 },
    action: 'export-png',
    nonce: '7',
  });
});

test('invalid or unknown values are ignored rather than guessed', () => {
  expect(
    parseLabLink({ sample: '9', font: 'comic-sans', align: 'up', dir: 'sideways', run: 'rm -rf', photo: 'https://x/y.jpg' }),
  ).toEqual({});
});

test('a photo without positive dimensions is passed with unknown size (0x0)', () => {
  expect(parseLabLink({ photo: 'file:///a.jpg' })).toEqual({ photo: { uri: 'file:///a.jpg', width: 0, height: 0 } });
});

test('array values from the router use the first entry', () => {
  expect(parseLabLink({ sample: ['2', '3'], run: ['stress'] })).toEqual({ sampleIndex: 2, action: 'stress' });
});

test('custom text is passed through verbatim in logical order, within a length limit', () => {
  expect(parseLabLink({ text: 'یہ دل بھی کیا چیز ہے!\nMeri zindagi.' })).toEqual({ text: 'یہ دل بھی کیا چیز ہے!\nMeri zindagi.' });
  expect(parseLabLink({ text: '' })).toEqual({});
  expect(parseLabLink({ text: 'x'.repeat(2001) })).toEqual({});
});
