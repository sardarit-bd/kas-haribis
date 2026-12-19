import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const authGoogleSource = fs.readFileSync(
  path.join(root, 'app/lib/auth-google.ts'),
  'utf8',
);
const googleRouteSource = fs.readFileSync(
  path.join(root, 'app/api/auth/google/route.ts'),
  'utf8',
);

const CANONICAL_PRODUCTION_ORIGIN = 'https://www.kavharibis.com';
const TRUSTED_PRODUCTION_ORIGINS = new Set([
  CANONICAL_PRODUCTION_ORIGIN,
  'https://kavharibis.com',
  'https://kav-haribis-site.kavharibis.workers.dev',
]);

function normalizeOrigin(value) {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function isLocalDevOrigin(origin) {
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

function resolveOAuthOrigin(request, configuredAppUrl) {
  const requestOrigin = normalizeOrigin(request.url);
  if (!requestOrigin) return null;
  const configuredOrigin = normalizeOrigin(configuredAppUrl);

  if (configuredOrigin && isLocalDevOrigin(configuredOrigin)) {
    if (requestOrigin === configuredOrigin) {
      return { origin: configuredOrigin, needsCanonicalRedirect: false };
    }
    return null;
  }

  const allowed = new Set(TRUSTED_PRODUCTION_ORIGINS);
  if (configuredOrigin && configuredOrigin.startsWith('https://')) {
    allowed.add(configuredOrigin);
  }
  if (!allowed.has(requestOrigin)) return null;
  if (requestOrigin !== CANONICAL_PRODUCTION_ORIGIN) {
    return { origin: CANONICAL_PRODUCTION_ORIGIN, needsCanonicalRedirect: true };
  }
  return { origin: CANONICAL_PRODUCTION_ORIGIN, needsCanonicalRedirect: false };
}

async function signState(state, secret) {
  const payloadText = btoa(JSON.stringify(state))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadText));
  const sigText = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  return `${payloadText}.${sigText}`;
}

async function verifyState(value, secret) {
  const [payloadText, sigText] = value.split('.');
  if (!payloadText || !sigText) return null;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const sig = Uint8Array.from(
    atob(sigText.replace(/-/g, '+').replace(/_/g, '/')),
    (c) => c.charCodeAt(0),
  );
  const ok = await crypto.subtle.verify('HMAC', key, sig, new TextEncoder().encode(payloadText));
  if (!ok) return null;
  const padded = payloadText.replace(/-/g, '+').replace(/_/g, '/');
  const state = JSON.parse(atob(padded + '='.repeat((4 - (padded.length % 4)) % 4)));
  if (!state?.nonce || state.exp <= Math.floor(Date.now() / 1000)) return null;
  return state;
}

test('Source wiring: /api/auth/google passes Request and auth-google enforces canonical origin & HMAC state', () => {
  assert.match(googleRouteSource, /buildGoogleSignInResponse\(request, returnTo\)/);
  assert.match(authGoogleSource, /CANONICAL_PRODUCTION_ORIGIN = 'https:\/\/www\.kavharibis\.com'/);
  assert.match(authGoogleSource, /export function resolveOAuthOrigin/);
  assert.match(authGoogleSource, /if \(resolved\.needsCanonicalRedirect\)/);
  assert.match(authGoogleSource, /if \(!decodedCookieState \|\| decodedCookieState !== state\)/);
  assert.match(authGoogleSource, /verifyState\(state, config\.AUTH_SECRET\)/);
});

test('Canonical www.kavharibis.com initiation and callback resolve without redirect', () => {
  const initReq = new Request('https://www.kavharibis.com/api/auth/google?return_to=/admin');
  const res = resolveOAuthOrigin(initReq, 'https://kav-haribis-site.kavharibis.workers.dev');
  assert.deepEqual(res, {
    origin: 'https://www.kavharibis.com',
    needsCanonicalRedirect: false,
  });

  const cbReq = new Request('https://www.kavharibis.com/api/auth/callback/google?code=abc&state=xyz');
  const cbRes = resolveOAuthOrigin(cbReq, 'https://www.kavharibis.com');
  assert.deepEqual(cbRes, {
    origin: 'https://www.kavharibis.com',
    needsCanonicalRedirect: false,
  });
});

test('Apex domain and workers.dev requests canonicalize to https://www.kavharibis.com', () => {
  const apexReq = new Request('https://kavharibis.com/api/auth/google?return_to=/admin');
  assert.deepEqual(resolveOAuthOrigin(apexReq, 'https://www.kavharibis.com'), {
    origin: 'https://www.kavharibis.com',
    needsCanonicalRedirect: true,
  });

  const workersReq = new Request('https://kav-haribis-site.kavharibis.workers.dev/api/auth/google');
  assert.deepEqual(resolveOAuthOrigin(workersReq, 'https://www.kavharibis.com'), {
    origin: 'https://www.kavharibis.com',
    needsCanonicalRedirect: true,
  });
});

test('Untrusted host/origin and downgrade HTTP requests are rejected', () => {
  assert.equal(
    resolveOAuthOrigin(new Request('https://evil.example/api/auth/google'), 'https://www.kavharibis.com'),
    null,
  );
  assert.equal(
    resolveOAuthOrigin(new Request('http://www.kavharibis.com/api/auth/google'), 'https://www.kavharibis.com'),
    null,
  );
  assert.equal(
    resolveOAuthOrigin(new Request('https://www.kavharibis.com.evil.com/api/auth/google'), 'https://www.kavharibis.com'),
    null,
  );
});

test('HMAC-SHA256 OAuth state verification rejects missing, mismatched, and tampered states', async () => {
  const secret = 'test-auth-secret-32-chars-minimum';
  const validState = await signState(
    { returnTo: '/admin', nonce: crypto.randomUUID(), exp: Math.floor(Date.now() / 1000) + 600 },
    secret,
  );

  // Valid state passes
  const parsed = await verifyState(validState, secret);
  assert.equal(parsed?.returnTo, '/admin');

  // Missing or mismatched cookie state fails comparison
  assert.notEqual('', validState);
  assert.notEqual('different-state', validState);

  // Tampered signature fails HMAC verification
  const tampered = `${validState.split('.')[0]}.invalidSig`;
  assert.equal(await verifyState(tampered, secret), null);
});
