import test from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../src/app.js';

test('mock gateway declines only fail-card', () => {
  assert.equal(decide('card'), 'SUCCESS');
  assert.equal(decide('fail-card'), 'DECLINED');
});
