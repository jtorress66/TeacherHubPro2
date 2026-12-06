import { getAppContainer } from '../../../../container.ts';

export const dynamic = 'force-dynamic';

/**
 * Resend's "email received" webhook for the founder's inbox: raw body and Svix signature headers
 * in, 200 or 400 out. Off (404) until RESEND_INBOUND_SECRET is set. The worker reads the email.
 */
export async function POST(request: Request): Promise<Response> {
  const accept = getAppContainer().acceptInboundEmail;
  if (accept === null) return Response.json({ error: 'not_found' }, { status: 404 });
  const result = await accept.execute({
    payload: await request.text(),
    signature: {
      id: request.headers.get('svix-id') ?? '',
      timestamp: request.headers.get('svix-timestamp') ?? '',
      signature: request.headers.get('svix-signature') ?? '',
    },
  });
  return result.ok
    ? Response.json({ received: true })
    : Response.json({ error: 'invalid_signature' }, { status: 400 });
}
