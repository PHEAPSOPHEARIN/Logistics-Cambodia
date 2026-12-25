import { normalizeEmail, normalizePhone } from './identifiers';

describe('identifiers', () => {
  it.each(['012 345 678', '+855 12 345 678', '85512345678', '012-345-678'])('normalizes %s', (input) => {
    expect(normalizePhone(input)).toBe('012345678');
  });
  it('leaves foreign numbers alone', () => expect(normalizePhone('+66 81 234 5678')).toBe('+66812345678'));
  it('lowercases email', () => expect(normalizeEmail(' A@B.Com ')).toBe('a@b.com'));
});
