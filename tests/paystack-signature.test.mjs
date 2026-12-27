import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { verifyPaystackSignature } from '../server/paystack-signature.mjs';

const rawBody = Buffer.from('{"event":"charge.success","data":{"amount":9000}}');
const legacySecret = 'sk_test_example';
const webhookSecret = 'whsec_example';
const timestamp = 1_800_000_000;

test('accepts a valid legacy Paystack signature over the raw body', () => {
  const signature = createHmac('sha512', legacySecret).update(rawBody).digest('hex');
  assert.equal(
    verifyPaystackSignature(rawBody, { 'x-paystack-signature': signature }, { secretKey: legacySecret }, timestamp),
    true,
  );
});

test('accepts a valid timestamped webhook signature', () => {
  const signature = createHmac('sha512', webhookSecret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');
  assert.equal(
    verifyPaystackSignature(
      rawBody,
      { 'paystack-signature': `t=${timestamp},v1=whk_key:${signature}` },
      { webhookSecret },
      timestamp,
    ),
    true,
  );
});

test('rejects tampered, malformed, or stale webhook signatures', () => {
  const signature = createHmac('sha512', webhookSecret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');
  const header = `t=${timestamp},v1=whk_key:${signature}`;
  assert.equal(
    verifyPaystackSignature(Buffer.from(`${rawBody.toString()} `), { 'paystack-signature': header }, { webhookSecret }, timestamp),
    false,
  );
  assert.equal(
    verifyPaystackSignature(rawBody, { 'paystack-signature': header }, { webhookSecret }, timestamp + 301),
    false,
  );
  assert.equal(
    verifyPaystackSignature(rawBody, { 'x-paystack-signature': 'not-a-signature' }, { secretKey: legacySecret }),
    false,
  );
});

test('accepts any valid signature in a rotation overlap', () => {
  const invalid = 'a'.repeat(128);
  const valid = createHmac('sha512', webhookSecret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');
  assert.equal(
    verifyPaystackSignature(
      rawBody,
      { 'paystack-signature': `t=${timestamp},v1=old:${invalid},v1=current:${valid}` },
      { webhookSecret },
      timestamp,
    ),
    true,
  );
});
