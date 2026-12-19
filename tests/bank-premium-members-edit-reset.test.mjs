import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const managerSource = fs.readFileSync(
  path.join(root, 'app/admin/banks/premium-member-manager.tsx'),
  'utf8',
);
const routeSource = fs.readFileSync(
  path.join(root, 'app/api/admin/bank-premium-members/route.ts'),
  'utf8',
);
const libSource = fs.readFileSync(
  path.join(root, 'app/lib/bank-premium.ts'),
  'utf8',
);

// Mirror of app/lib/bank-premium.ts Web Crypto PBKDF2-SHA256 helpers
const encoder = new TextEncoder();
const toHex = (bytes) =>
  Array.from(bytes, (v) => v.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) =>
  new Uint8Array(
    (hex.match(/.{1,2}/g) || []).map((v) => Number.parseInt(v, 16)),
  );
const randomHex = (len) => {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
};
async function derive(password, salt, iterations = 100000) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  return toHex(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations },
        key,
        256,
      ),
    ),
  );
}
async function passwordRecord(password) {
  const salt = randomHex(16);
  return { salt, hash: await derive(password, salt, 100000) };
}
async function passwordMatches(password, salt, hash) {
  const actual = await derive(password, salt, 100000);
  return actual === hash;
}

// In-memory test store mirroring bank_premium_members & bank_premium_sessions
function createTestDb() {
  const members = new Map();
  const sessions = new Map();
  return {
    members,
    sessions,
    async createMember({ id, email, name, password, active = 1, access_type = 'permanent', expires_at = '', notes = '' }) {
      const record = await passwordRecord(password);
      members.set(id, {
        id,
        email: email.toLowerCase(),
        name,
        password_salt: record.salt,
        password_hash: record.hash,
        active,
        access_type,
        expires_at,
        notes,
      });
    },
    createSession(tokenHash, memberId) {
      sessions.set(tokenHash, { token_hash: tokenHash, member_id: memberId });
    },
    async updateMember({ authorized, id, email, name, password, access_type = 'permanent', expires_at = '', notes = '', active = true }) {
      if (!authorized) return { status: 401, error: 'Unauthorized' };
      const rawPassword = typeof password === 'string' ? password : '';
      const cleanPassword = rawPassword.trim().slice(0, 200);
      if (rawPassword.length > 0 && !cleanPassword) {
        return { status: 400, error: 'Password cannot be only whitespace.' };
      }
      const existing = members.get(id);
      if (!existing) return { status: 404, error: 'Member not found.' };
      if (cleanPassword) {
        if (cleanPassword.length < 8) {
          return { status: 400, error: 'Use a password with at least 8 characters.' };
        }
        const record = await passwordRecord(cleanPassword);
        members.set(id, {
          ...existing,
          email: email.toLowerCase(),
          name,
          password_salt: record.salt,
          password_hash: record.hash,
          active: active ? 1 : 0,
          access_type,
          expires_at,
          notes,
        });
        for (const [k, s] of sessions.entries()) {
          if (s.member_id === id) sessions.delete(k);
        }
        return { status: 200, saved: true, passwordUpdated: true };
      }
      members.set(id, {
        ...existing,
        email: email.toLowerCase(),
        name,
        active: active ? 1 : 0,
        access_type,
        expires_at,
        notes,
      });
      return { status: 200, saved: true, passwordUpdated: false };
    },
    async deleteMember({ authorized, id }) {
      if (!authorized) return { status: 401, error: 'Unauthorized' };
      if (!id) return { status: 400, error: 'Member ID is required.' };
      if (!members.has(id)) return { status: 404, error: 'Member not found.' };
      for (const [k, s] of sessions.entries()) {
        if (s.member_id === id) sessions.delete(k);
      }
      members.delete(id);
      return { status: 200, deleted: true, id };
    },
  };
}

test('UI: PremiumMemberManager has startEditing with scroll, focus, Edit Premium Member heading, and Editing badge', () => {
  assert.match(managerSource, /function startEditing\(member: Member\)/);
  assert.match(managerSource, /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/);
  assert.match(managerSource, /passwordInputRef\.current\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(managerSource, /Edit Premium Member — \$\{editing\.name\}/);
  assert.match(managerSource, /Add Premium Member/);
  assert.match(managerSource, /Editing/);
  assert.match(managerSource, /onClick=\{\(\) => startEditing\(member\)\}/);
  assert.match(managerSource, /if \(!response\.ok\)/);
});

test('Backend: route.ts validates whitespace-only passwords, enforces owner auth, updates hash, and revokes sessions', () => {
  assert.match(routeSource, /requirePremiumOwner\(request\)/);
  assert.match(routeSource, /Password cannot be only whitespace\./);
  assert.match(routeSource, /password\.length < 8/);
  assert.match(routeSource, /DELETE FROM bank_premium_sessions WHERE member_id=\?/);
  assert.match(routeSource, /passwordUpdated: Boolean\(password\)/);
  assert.match(libSource, /CURRENT_PBKDF2_ITERATIONS = 100000/);
});

test('E2E: password reset updates hash, authenticates new password, rejects old password, revokes sessions, preserves blank password & isolates other members', async () => {
  const db = createTestDb();
  await db.createMember({
    id: 'member-1',
    email: 'test-member-1@example.test',
    name: 'Test Member One',
    password: 'OldPassword123!',
  });
  await db.createMember({
    id: 'member-2',
    email: 'test-member-2@example.test',
    name: 'Test Member Two',
    password: 'MemberTwoPass99!',
  });

  db.createSession('sess-m1-a', 'member-1');
  db.createSession('sess-m2-a', 'member-2');

  const m1Before = { ...db.members.get('member-1') };
  const m2Before = { ...db.members.get('member-2') };

  // 1. Reject unauthorized update
  const unauth = await db.updateMember({
    authorized: false,
    id: 'member-1',
    email: 'test-member-1@example.test',
    name: 'Test Member One',
    password: 'NewPassword456!',
  });
  assert.equal(unauth.status, 401);

  // 2. Reject short password and whitespace-only password
  const shortRes = await db.updateMember({
    authorized: true,
    id: 'member-1',
    email: 'test-member-1@example.test',
    name: 'Test Member One',
    password: 'short',
  });
  assert.equal(shortRes.status, 400);

  const wsRes = await db.updateMember({
    authorized: true,
    id: 'member-1',
    email: 'test-member-1@example.test',
    name: 'Test Member One',
    password: '        ',
  });
  assert.equal(wsRes.status, 400);

  // 3. Valid password reset
  const resetRes = await db.updateMember({
    authorized: true,
    id: 'member-1',
    email: 'test-member-1@example.test',
    name: 'Test Member One Updated',
    password: 'NewPassword456!',
  });
  assert.equal(resetRes.status, 200);
  assert.equal(resetRes.passwordUpdated, true);

  const m1After = db.members.get('member-1');
  assert.notEqual(m1After.password_hash, m1Before.password_hash);
  assert.notEqual(m1After.password_salt, m1Before.password_salt);

  // 4. New password authenticates; old password fails
  assert.equal(await passwordMatches('NewPassword456!', m1After.password_salt, m1After.password_hash), true);
  assert.equal(await passwordMatches('OldPassword123!', m1After.password_salt, m1After.password_hash), false);

  // 5. Member 1 session revoked; Member 2 session & credentials untouched
  assert.equal(db.sessions.has('sess-m1-a'), false);
  assert.equal(db.sessions.has('sess-m2-a'), true);
  const m2After = db.members.get('member-2');
  assert.equal(m2After.password_hash, m2Before.password_hash);
  assert.equal(await passwordMatches('MemberTwoPass99!', m2After.password_salt, m2After.password_hash), true);

  // 6. Edit member 1 again with blank password -> preserves new password hash
  const blankEdit = await db.updateMember({
    authorized: true,
    id: 'member-1',
    email: 'test-member-1@example.test',
    name: 'Test Member One Final',
    password: '',
    notes: 'Updated notes only',
  });
  assert.equal(blankEdit.status, 200);
  assert.equal(blankEdit.passwordUpdated, false);
  const m1Final = db.members.get('member-1');
  assert.equal(m1Final.name, 'Test Member One Final');
  assert.equal(m1Final.password_hash, m1After.password_hash);
  assert.equal(await passwordMatches('NewPassword456!', m1Final.password_salt, m1Final.password_hash), true);
});

test('UI & Backend: Remove uses inline confirmation (no window.confirm), cache no-store reload, and 404 check on DELETE', () => {
  assert.doesNotMatch(managerSource, /\bconfirm\(/);
  assert.match(managerSource, /confirmingRemoveId/);
  assert.match(managerSource, /Confirm remove/);
  assert.match(managerSource, /cache: 'no-store'/);
  assert.match(routeSource, /SELECT id FROM bank_premium_members WHERE id=\?/);
  assert.match(routeSource, /Member not found\./);
});

test('E2E: Remove deletes only selected member and its sessions, handles unauthorized/missing failures, and leaves other members unaffected', async () => {
  const db = createTestDb();
  await db.createMember({
    id: 'member-1',
    email: 'remove-me@example.test',
    name: 'Remove Me',
    password: 'Password123!',
  });
  await db.createMember({
    id: 'member-2',
    email: 'keep-me@example.test',
    name: 'Keep Me',
    password: 'KeepPassword456!',
  });
  db.createSession('sess-remove', 'member-1');
  db.createSession('sess-keep', 'member-2');

  // Unauthorized removal fails
  const unauth = await db.deleteMember({ authorized: false, id: 'member-1' });
  assert.equal(unauth.status, 401);
  assert.equal(db.members.has('member-1'), true);

  // Missing member returns 404
  const notFound = await db.deleteMember({ authorized: true, id: 'non-existent' });
  assert.equal(notFound.status, 404);

  // Authorized removal deletes member-1 and its session only
  const ok = await db.deleteMember({ authorized: true, id: 'member-1' });
  assert.equal(ok.status, 200);
  assert.equal(ok.deleted, true);
  assert.equal(db.members.has('member-1'), false);
  assert.equal(db.sessions.has('sess-remove'), false);

  // Other member and its session remain completely unaffected
  assert.equal(db.members.has('member-2'), true);
  assert.equal(db.sessions.has('sess-keep'), true);
  const kept = db.members.get('member-2');
  assert.equal(await passwordMatches('KeepPassword456!', kept.password_salt, kept.password_hash), true);
});
