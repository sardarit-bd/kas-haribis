import { getAuthEnv } from './auth-config';

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function signPayload(payload: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return new Uint8Array(signature);
}

/**
 * Generates an HMAC-SHA256 signed unsubscribe token bound to subscriberId and email.
 * Format: <base64url(subscriberId)>.<base64url(hmac(subscriberId:email))>
 * Does not expose the subscriber email address in the token.
 */
export async function createUnsubscribeToken(
  subscriberId: string,
  email: string,
  secretOverride?: string,
): Promise<string> {
  const secret = secretOverride || (await getAuthEnv()).AUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET is required to generate unsubscribe tokens.');
  }
  const cleanId = String(subscriberId || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanId || !cleanEmail) {
    throw new Error('Subscriber ID and email are required.');
  }
  const idPart = toBase64Url(encoder.encode(cleanId));
  const sigBytes = await signPayload(`${cleanId}:${cleanEmail}`, secret);
  const sigPart = toBase64Url(sigBytes);
  return `${idPart}.${sigPart}`;
}

/**
 * Extracts the subscriber ID from an unsubscribe token without trusting it yet.
 */
export function parseSubscriberIdFromToken(token: string): string | null {
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const idBytes = fromBase64Url(parts[0]);
  if (!idBytes || idBytes.length === 0) return null;
  try {
    return new TextDecoder().decode(idBytes);
  } catch {
    return null;
  }
}

/**
 * Verifies an unsubscribe token against the subscriber's ID and email using timing-safe comparison.
 */
export async function verifyUnsubscribeToken(
  token: string,
  subscriberId: string,
  email: string,
  secretOverride?: string,
): Promise<boolean> {
  const secret = secretOverride || (await getAuthEnv()).AUTH_SECRET;
  if (!secret) return false;
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;

  const parsedId = parseSubscriberIdFromToken(token);
  if (!parsedId || parsedId !== String(subscriberId || '').trim()) {
    return false;
  }

  const providedSig = fromBase64Url(parts[1]);
  if (!providedSig) return false;

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return false;

  const expectedSig = await signPayload(`${parsedId}:${cleanEmail}`, secret);
  return timingSafeEqualBytes(providedSig, expectedSig);
}
