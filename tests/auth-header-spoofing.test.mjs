import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const repoRoot = process.cwd();
const proxySource = fs.readFileSync(path.join(repoRoot, 'proxy.ts'), 'utf8');
const requestAuthSource = fs.readFileSync(
  path.join(repoRoot, 'app/lib/request-auth.ts'),
  'utf8',
);

test('proxy.ts unconditionally strips x-kh-admin-elevated and x-kh-staff-email before any early return', () => {
  const proxyFnIndex = proxySource.indexOf('export async function proxy(');
  assert.ok(proxyFnIndex !== -1, 'proxy() export must exist');

  const body = proxySource.slice(proxyFnIndex);
  const deleteElevatedIdx = body.indexOf('headers.delete(ADMIN_ELEVATED_HEADER)');
  const deleteStaffIdx = body.indexOf("headers.delete('x-kh-staff-email')");
  const firstReturnIdx = body.indexOf('return NextResponse.next(');

  assert.ok(deleteElevatedIdx !== -1, 'must delete ADMIN_ELEVATED_HEADER');
  assert.ok(deleteStaffIdx !== -1, 'must delete x-kh-staff-email');
  assert.ok(
    deleteElevatedIdx < firstReturnIdx && deleteStaffIdx < firstReturnIdx,
    'header stripping must happen before the first NextResponse.next() return',
  );

  // Ensure no bare NextResponse.next() calls remain without sanitized request headers
  assert.equal(
    /NextResponse\.next\(\s*\)/.test(body),
    false,
    'proxy() must never call bare NextResponse.next() without sanitized headers',
  );
});

test('proxy.ts blocks staff elevation for owner-only /api/admin/bank-premium-members', () => {
  assert.equal(
    proxySource.includes("['/api/admin/bank-premium-members', 'banks']"),
    false,
    '/api/admin/bank-premium-members must not be mapped to delegatable banks section',
  );
  assert.ok(
    proxySource.includes("pathname.startsWith('/api/admin/bank-premium-members')"),
    'sectionFor() must explicitly return null for /api/admin/bank-premium-members',
  );
});

test('request-auth.ts verifies session cookie before honoring ADMIN_ELEVATED_HEADER', () => {
  const fnIndex = requestAuthSource.indexOf('export async function getRequestEmail(');
  assert.ok(fnIndex !== -1, 'getRequestEmail() export must exist');

  const body = requestAuthSource.slice(fnIndex);
  const cookieIdx = body.indexOf('getUserFromCookieHeader(');
  const elevatedIdx = body.indexOf('ADMIN_ELEVATED_HEADER');

  assert.ok(cookieIdx !== -1, 'must call getUserFromCookieHeader');
  assert.ok(elevatedIdx !== -1, 'must check ADMIN_ELEVATED_HEADER');
  assert.ok(
    cookieIdx < elevatedIdx,
    'getUserFromCookieHeader must run before checking ADMIN_ELEVATED_HEADER',
  );
  assert.ok(
    body.includes('staffEmail === sessionEmail'),
    'staff elevation must bind x-kh-staff-email to the authenticated session email',
  );
});

test('simulated spoofed headers cannot elevate unauthenticated or unauthorized requests', () => {
  const ADMIN_ELEVATED_HEADER = 'x-kh-admin-elevated';
  const OWNERS = ['mdemong87@gmail.com', 'kavharibis@gmail.com', 'sardarit.bd.official@gmail.com'];
  const isOwner = (e) => OWNERS.includes(String(e || '').toLowerCase());

  function simulateProxy(incomingHeaders, sessionEmail, allowed) {
    const headers = new Headers(incomingHeaders);
    headers.delete(ADMIN_ELEVATED_HEADER);
    headers.delete('x-kh-staff-email');
    if (!sessionEmail) return headers;
    if (isOwner(sessionEmail)) {
      headers.set(ADMIN_ELEVATED_HEADER, '1');
      return headers;
    }
    if (!allowed) return headers;
    headers.set('x-kh-staff-email', sessionEmail);
    headers.set(ADMIN_ELEVATED_HEADER, '1');
    return headers;
  }

  // 1. Unauthenticated attacker spoofing both headers
  const anon = simulateProxy(
    { 'x-kh-admin-elevated': '1', 'x-kh-staff-email': 'kavharibis@gmail.com' },
    '',
    false,
  );
  assert.equal(anon.get(ADMIN_ELEVATED_HEADER), null);
  assert.equal(anon.get('x-kh-staff-email'), null);

  // 2. Unauthorized logged-in user spoofing both headers
  const unauth = simulateProxy(
    { 'x-kh-admin-elevated': '1', 'x-kh-staff-email': 'evil@example.com' },
    'evil@example.com',
    false,
  );
  assert.equal(unauth.get(ADMIN_ELEVATED_HEADER), null);
  assert.equal(unauth.get('x-kh-staff-email'), null);

  // 3. Legitimate staff accessing assigned section
  const staff = simulateProxy({}, 'staff@example.com', true);
  assert.equal(staff.get(ADMIN_ELEVATED_HEADER), '1');
  assert.equal(staff.get('x-kh-staff-email'), 'staff@example.com');

  // 4. Legitimate owner (even if spoofed x-kh-staff-email was sent)
  const owner = simulateProxy({ 'x-kh-staff-email': 'spoof@evil.com' }, 'kavharibis@gmail.com', false);
  assert.equal(owner.get(ADMIN_ELEVATED_HEADER), '1');
  assert.equal(owner.get('x-kh-staff-email'), null);
});
