import { createHmac, timingSafeEqual } from 'node:crypto';

function safeHexEqual(expectedHex, candidateHex) {
  if (!/^[0-9a-f]{128}$/i.test(candidateHex)) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const candidate = Buffer.from(candidateHex, 'hex');
  return expected.length === candidate.length && timingSafeEqual(expected, candidate);
}

export function verifyPaystackSignature(rawBody, headers, secrets, now = Math.floor(Date.now() / 1000)) {
  if (!Buffer.isBuffer(rawBody) || !headers || typeof headers !== 'object') return false;

  const modern = headers['paystack-signature'];
  if (typeof modern === 'string' && secrets.webhookSecret) {
    let timestamp;
    const signatures = [];
    for (const part of modern.split(',')) {
      const separator = part.indexOf('=');
      if (separator === -1) continue;
      const key = part.slice(0, separator).trim();
      const value = part.slice(separator + 1).trim();
      if (key === 't') {
        if (timestamp !== undefined || !/^\d+$/.test(value)) return false;
        timestamp = Number(value);
      } else if (key === 'v1') {
        const colon = value.indexOf(':');
        if (colon !== -1) signatures.push(value.slice(colon + 1));
      }
    }
    if (timestamp === undefined || Math.abs(now - timestamp) > 300 || signatures.length === 0) return false;

    const expected = createHmac('sha512', secrets.webhookSecret)
      .update(`${timestamp}.`)
      .update(rawBody)
      .digest('hex');
    return signatures.some((signature) => safeHexEqual(expected, signature));
  }

  const legacy = headers['x-paystack-signature'];
  if (typeof legacy !== 'string' || !secrets.secretKey) return false;
  const expected = createHmac('sha512', secrets.secretKey).update(rawBody).digest('hex');
  return safeHexEqual(expected, legacy);
}
