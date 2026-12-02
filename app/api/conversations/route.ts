import { NextRequest } from 'next/server';
import { dbCall } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Row = { id: string; title: string; model: string; updated_at: string };

/** GET /api/conversations?sessionId=...  ← قائمة محادثات الجلسة */
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId');
  if (!sessionId) return Response.json({ conversations: [], persistence: false });

  const { data, ok } = await dbCall<Row[]>((client) =>
    client
      .from('chat_conversations')
      .select('id,title,model,updated_at')
      .eq('session_id', sessionId)
      .order('updated_at', { ascending: false })
      .limit(50)
      .then((res) => {
        if (res.error) throw new Error(res.error.message);
        return (res.data ?? []) as Row[];
      })
  );

  if (!ok || !data) return Response.json({ conversations: [], persistence: false });
  return Response.json({ conversations: data, persistence: true });
}

/** DELETE /api/conversations?sessionId=...&id=... */
export async function DELETE(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId');
  const id = req.nextUrl.searchParams.get('id');

  if (!sessionId || !id) return Response.json({ ok: true, persistence: false });

  const { ok } = await dbCall<true>((client) =>
    client
      .from('chat_conversations')
      .delete()
      .eq('id', id)
      .eq('session_id', sessionId)
      .then((res) => {
        if (res.error) throw new Error(res.error.message);
        return true as const;
      })
  );

  return Response.json({ ok, persistence: ok });
}
