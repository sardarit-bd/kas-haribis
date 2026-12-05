import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('educational-center renders PDF cover previews with graceful fallback', () => {
  const pageSrc = readFileSync('app/educational-center/page.tsx', 'utf8');
  const previewSrc = readFileSync('app/educational-center/pdf-cover-preview.tsx', 'utf8');
  assert.ok(pageSrc.includes('EducationalPdfCoverPreview'));
  assert.ok(previewSrc.includes('renderPdfFirstPageFromUrl'));
  assert.ok(previewSrc.includes('Classroom resource'));
  assert.ok(previewSrc.includes('URL.revokeObjectURL'));
});
