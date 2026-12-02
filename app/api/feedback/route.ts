import { NextRequest } from 'next/server';
import { dbCall } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as
    | { sessionId?: string; messageId?: string; rating?: string }
    | null;

  if (!body?.sessionId || (body.rating !== 'up' && body.rating !== 'down')) {
    return Response.json({ ok: false, error: 'INVALID_INPUT' }, { status: 400 });
  }

  const { ok } = await dbCall<true>((client) =>
    client
      .from('chat_feedback')
      .insert({
        session_id: body.sessionId,
        message_id: body.messageId ?? null,
        rating: body.rating
      })
      .then((res) => {
        if (res.error && res.error.code !== '23503') throw new Error(res.error.message);
        return true as const;
      })
  );

  return Response.json({ ok, persistence: ok });
}
