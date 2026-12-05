import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('admin-only CSS is scoped to app/admin/layout.tsx and removed from app/layout.tsx', () => {
  const rootLayout = readFileSync('app/layout.tsx', 'utf8');
  const adminLayout = readFileSync('app/admin/layout.tsx', 'utf8');
  const adminCssFiles = [
    'admin-empty-message.css',
    'analytics-admin.css',
    'analytics-daily.css',
    'certification-admin.css',
    'invoices.css',
    'seforim-admin-pdf.css',
  ];
  for (const file of adminCssFiles) {
    assert.ok(!rootLayout.includes(file), `Root layout should not import ${file}`);
    assert.ok(adminLayout.includes(file), `Admin layout should import ${file}`);
  }
});

test('app/page.tsx is a Server Component using MotionSection', () => {
  const pageSrc = readFileSync('app/page.tsx', 'utf8');
  assert.ok(!pageSrc.startsWith("'use client'"), 'app/page.tsx must not be a Client Component');
  assert.ok(pageSrc.includes('MotionSection'));
  assert.ok(pageSrc.includes('HeroSlider'));
  assert.ok(pageSrc.includes('SubscriptionForm'));
});

test('directories.ts uses per-binding WeakMap ensureOnce with failure retry', () => {
  const dirSrc = readFileSync('app/lib/directories.ts', 'utf8');
  assert.ok(dirSrc.includes('new WeakMap<object, Map<string, Promise<void>>>()'));
  assert.ok(dirSrc.includes('cache!.delete(key)'));
  assert.ok(dirSrc.includes("ensureOnce(db, 'banks'"));
  assert.ok(dirSrc.includes("ensureOnce(db, 'ribbis_alerts'"));
});
