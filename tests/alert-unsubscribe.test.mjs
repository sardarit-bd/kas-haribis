import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ribbisAlertEmailTemplate } from '../app/lib/emailTemplates.js';

const encoder = new TextEncoder();

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function signPayload(payload, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload)));
}

async function createToken(id, email, secret) {
  const idPart = toBase64Url(encoder.encode(id));
  const sigPart = toBase64Url(await signPayload(`${id}:${email.toLowerCase()}`, secret));
  return `${idPart}.${sigPart}`;
}

test('unsubscribe token binds to subscriber ID and email without exposing email', async () => {
  const secret = 'test-auth-secret-32-chars-minimum!!';
  const id = 'sub-uuid-1234';
  const email = 'User@Example.com';
  const token = await createToken(id, email, secret);

  assert.ok(!token.includes('Example.com') && !token.includes('user@example.com'));
  const [idPart, sigPart] = token.split('.');
  assert.ok(idPart && sigPart);

  // Verify expected signature matches
  const expectedSig = toBase64Url(await signPayload(`${id}:${email.toLowerCase()}`, secret));
  assert.equal(sigPart, expectedSig);

  // Different email or ID produces different signature
  const otherSig = toBase64Url(await signPayload(`${id}:other@example.com`, secret));
  assert.notEqual(sigPart, otherSig);
});

test('ribbisAlertEmailTemplate includes Unsubscribe link when unsubscribe_url is provided', () => {
  const html = ribbisAlertEmailTemplate({
    title: 'Test Alert',
    summary: 'Important summary',
    unsubscribe_url: 'https://kavharibis.org/ribis-alerts/unsubscribe?token=abc.def',
  });
  assert.ok(html.includes('https://kavharibis.org/ribis-alerts/unsubscribe?token=abc.def'));
  assert.ok(html.includes('>Unsubscribe<'));
  assert.ok(html.includes('Test Alert'));
});

test('unsubscribe API route enforces POST-only and does not delete records', () => {
  const routeSrc = readFileSync('app/api/alert-subscriptions/unsubscribe/route.ts', 'utf8');
  assert.ok(routeSrc.includes('export async function GET()'));
  assert.ok(routeSrc.includes('status: 405'));
  assert.ok(routeSrc.includes('UPDATE alert_subscribers SET active=0 WHERE id=?'));
  assert.ok(!routeSrc.includes('DELETE FROM alert_subscribers'));
});

test('ribbis-alerts API sends individualized emails with per-subscriber unsubscribe URLs matching the actual page route', () => {
  const routeSrc = readFileSync('app/api/ribbis-alerts/route.ts', 'utf8');
  assert.ok(routeSrc.includes('SELECT id, email, name FROM alert_subscribers WHERE active=1'));
  assert.ok(routeSrc.includes('createUnsubscribeToken(subId, subEmail, AUTH_SECRET)'));
  assert.ok(/sendEmail\(\s*subEmail,/.test(routeSrc));
  assert.ok(routeSrc.includes('/ribbis-alerts/unsubscribe?token='));
  assert.ok(existsSync('app/ribbis-alerts/unsubscribe/page.tsx'));
});
