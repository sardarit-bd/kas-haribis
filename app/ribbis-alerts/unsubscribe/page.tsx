'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleConfirm() {
    if (!token) {
      setStatus('error');
      setErrorMessage('This unsubscribe link is missing a valid token.');
      return;
    }
    setStatus('submitting');
    setErrorMessage('');
    try {
      const res = await fetch('/api/alert-subscriptions/unsubscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = (await res.json()) as { unsubscribed?: boolean; error?: string };
      if (!res.ok || !data.unsubscribed) {
        setStatus('error');
        setErrorMessage(data.error || 'Could not process your unsubscribe request.');
        return;
      }
      setStatus('success');
    } catch {
      setStatus('error');
      setErrorMessage('Network error. Please try again.');
    }
  }

  return (
    <main
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
        backgroundColor: '#f8fafc',
      }}
    >
      <div
        style={{
          maxWidth: '480px',
          width: '100%',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          padding: '2rem',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1a202c', marginBottom: '0.75rem' }}>
          Ribbis Alert Unsubscribe
        </h1>

        {status === 'success' ? (
          <>
            <p style={{ color: '#276749', backgroundColor: '#f0fff4', padding: '1rem', borderRadius: '8px', marginBottom: '1.25rem' }}>
              You have been unsubscribed and will no longer receive Ribbis Alert emails from Kav Haribis.
            </p>
            <Link
              href="/ribis-alerts"
              style={{
                display: 'inline-block',
                color: '#b7791f',
                fontWeight: 600,
                textDecoration: 'underline',
              }}
            >
              Return to Ribbis Alerts
            </Link>
          </>
        ) : (
          <>
            <p style={{ color: '#4a5568', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              Please confirm below if you would like to stop receiving Ribbis Alert email notifications from Kav Haribis.
            </p>

            {status === 'error' && (
              <p style={{ color: '#c53030', backgroundColor: '#fff5f5', padding: '0.75rem', borderRadius: '8px', marginBottom: '1.25rem' }}>
                {errorMessage}
              </p>
            )}

            <button
              type="button"
              onClick={handleConfirm}
              disabled={status === 'submitting' || !token}
              style={{
                backgroundColor: '#b7791f',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                fontWeight: 600,
                cursor: status === 'submitting' || !token ? 'not-allowed' : 'pointer',
                opacity: status === 'submitting' || !token ? 0.65 : 1,
                marginBottom: '1.25rem',
              }}
            >
              {status === 'submitting' ? 'Unsubscribing…' : 'Confirm Unsubscribe'}
            </button>

            <div>
              <Link href="/ribis-alerts" style={{ color: '#718096', fontSize: '0.875rem', textDecoration: 'underline' }}>
                Back to Ribbis Alerts
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center' }}>Loading…</div>}>
      <UnsubscribeContent />
    </Suspense>
  );
}
