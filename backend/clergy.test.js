import test from 'node:test';
import assert from 'node:assert/strict';
import { detectCrisis } from './src/server/crisis.ts';
import { getPastoralResponse } from './src/server/pastoralResponse.ts';
import { sendMail } from './src/server/mail.ts';

test('detectCrisis flags self-harm and suicide phrases', () => {
  assert.equal(detectCrisis('I want to kill myself').isCrisis, true);
  assert.equal(detectCrisis('thinking of ending my life').isCrisis, true);
  assert.equal(detectCrisis('suicidal thoughts').isCrisis, true);
  assert.equal(detectCrisis('no reason to live').isCrisis, true);
  assert.equal(detectCrisis('cut myself').isCrisis, true);
});

test('detectCrisis returns false for ordinary prayer text', () => {
  assert.equal(detectCrisis('Please pray for my job interview').isCrisis, false);
  assert.equal(detectCrisis('Healing for my mother').isCrisis, false);
  assert.equal(detectCrisis('').isCrisis, false);
});

test('getPastoralResponse returns verse and prayer for anxiety', () => {
  const res = getPastoralResponse('I feel anxiety and worry');
  assert.ok(res.verse);
  assert.match(res.verse.reference, /Philippians/);
  assert.ok(res.prayer);
  assert.match(res.prayer, /Lord/);
});

test('getPastoralResponse returns verse and prayer for health/healing', () => {
  const res = getPastoralResponse('Please pray for my healing and health');
  assert.ok(res.verse);
  assert.ok(res.prayer);
});

test('getPastoralResponse returns verse and prayer for finances/provision', () => {
  const res = getPastoralResponse('I need help with finances and provision');
  assert.ok(res.verse);
  assert.ok(res.prayer);
});

test('getPastoralResponse falls back to other prayer for unknown text', () => {
  const res = getPastoralResponse('blah blah xyzzy unrelated');
  assert.ok(res.prayer);
  assert.match(res.prayer, /Lord/);
});

test('sendMail dev mode returns ok without SMTP', async () => {
  const prevHost = process.env.SMTP_HOST;
  delete process.env.SMTP_HOST;
  try {
    const result = await sendMail({
      to: 'test@example.com',
      subject: 'Test',
      text: 'hello',
    });
    assert.equal(result.ok, true);
    assert.equal(result.info, 'dev-outbox');
  } finally {
    if (prevHost === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = prevHost;
  }
});
