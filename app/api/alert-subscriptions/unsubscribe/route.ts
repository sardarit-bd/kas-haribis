import { ensureAlertSubscribers } from '../../../lib/directories';
import {
  parseSubscriberIdFromToken,
  verifyUnsubscribeToken,
} from '../../../lib/alert-unsubscribe';

export async function GET() {
  return Response.json(
    { error: 'Method not allowed. Use POST to confirm unsubscribe.' },
    { status: 405 },
  );
}

export async function POST(request: Request) {
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const token = String(body?.token || '').trim();
  if (!token) {
    return Response.json({ error: 'Missing unsubscribe token.' }, { status: 400 });
  }

  const subscriberId = parseSubscriberIdFromToken(token);
  if (!subscriberId) {
    return Response.json({ error: 'Invalid unsubscribe token.' }, { status: 400 });
  }

  const { env } = await import('cloudflare:workers');
  await ensureAlertSubscribers(env.DB);

  const subscriber = (await env.DB.prepare(
    'SELECT id, email, active FROM alert_subscribers WHERE id=?',
  )
    .bind(subscriberId)
    .first()) as { id: string; email: string; active: number } | null;

  if (!subscriber) {
    return Response.json({ error: 'Invalid or expired unsubscribe link.' }, { status: 404 });
  }

  const valid = await verifyUnsubscribeToken(token, subscriber.id, subscriber.email);
  if (!valid) {
    return Response.json({ error: 'Invalid or tampered unsubscribe token.' }, { status: 403 });
  }

  if (Number(subscriber.active) !== 0) {
    await env.DB.prepare('UPDATE alert_subscribers SET active=0 WHERE id=?')
      .bind(subscriber.id)
      .run();
  }

  return Response.json({ unsubscribed: true, alreadyUnsubscribed: Number(subscriber.active) === 0 });
}
