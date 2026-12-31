import { deleteOwnAccount, deletionInput } from '@/lib/account-deletion';
import { endpoint, json, rateLimit, readJson, verifyOrigin } from '@/lib/api';
import { authenticate, digest, HttpError, sessionCookie, sessionToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  return endpoint(async () => {
    verifyOrigin(request);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      throw new HttpError(415, 'Send JSON.');
    const actor = await authenticate(request);
    await rateLimit(request, 'delete-account', 5, actor);
    const input = await readJson(request, deletionInput);
    try {
      await deleteOwnAccount(actor, digest(sessionToken(request)!), input);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      // Never echo or log database values, encrypted payloads or credentials.
      return json({ error: 'Deletion could not be confirmed. Check your sign-in before trying again.' }, 503);
    }
    return json({ deleted: true }, 200, { 'Set-Cookie': sessionCookie('', true) });
  });
}
