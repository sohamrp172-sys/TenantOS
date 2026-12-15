const { test } = require('node:test');
const assert = require('node:assert/strict');
const extractSubdomain = require('../utils/extractSubdomain');

test('extractSubdomain', async (t) => {
  const cases = [
    ['abc.localhost', 'abc'],
    ['xyz.localhost', 'xyz'],
    ['abc.localhost:5000', 'abc'],
    ['abc.tenantos.com', 'abc'],
    ['localhost', null],
    ['localhost:5000', null],
    ['', null],
    ['www.tenantos.com', null],
  ];
  for (const [input, expected] of cases) {
    await t.test(`"${input}" → ${expected}`, () => {
      assert.equal(extractSubdomain(input), expected);
    });
  }
});
