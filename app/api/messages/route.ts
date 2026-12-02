import { NextRequest } from 'next/server';
import { dbCall } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Row = { id: string; role: string; content: string; created_at: string };

/** GET /api/messages?conversationId=...&sessionId=... */
export async function GET(req: NextRequest) {
  const conversationId = req.nextUrl.searchParams.get('conversationId');
  const sessionId = req.nextUrl.searchParams.get('sessionId');
  if (!conversationId || !sessionId) return Response.json({ messages: [] });

  const { data, ok } = await dbCall<Row[]>(async (client) => {
    const convo = await client
      .from('chat_conversations')
      .select('id')
      .eq('id', conversationId)
      .eq('session_id', sessionId)
      .maybeSingle();

    if (!convo.data) return [];

    const msgs = await client
      .from('chat_messages')
      .select('id,role,content,created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(200);

    if (msgs.error) throw new Error(msgs.error.message);
    return (msgs.data ?? []) as Row[];
  }, 3200);

  return Response.json({ messages: data ?? [], persistence: ok });
}
