import { NextRequest } from 'next/server';
import { dbCall } from '@/lib/supabase';
import {
  DEFAULT_MODEL,
  DEFAULT_SYSTEM_PROMPT,
  apiKeyConfigured,
  isModelId,
  streamGeminiReply,
  type ChatMessage
} from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Body = {
  conversationId?: string;
  sessionId?: string;
  model?: string;
  systemPrompt?: string;
  messages?: ChatMessage[];
};

const encoder = new TextEncoder();

function sse(event: string, data: unknown) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function demoReply(userText: string) {
  return `**وضع العرض التجريبي** — لم يتم إعداد مفتاح Gemini بعد.

لقد استلمت رسالتك: «${userText.slice(0, 180)}»

لتشغيل الردود الحقيقية:
1. احصل على مفتاح من [Google AI Studio](https://aistudio.google.com/apikey).
2. أضِفه في Vercel → Project → Settings → Environment Variables باسم GEMINI_API_KEY.
3. أعد النشر (Redeploy).

بعد ذلك ستعمل المحادثة والبثّ المباشر تلقائياً. ✨`;
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return new Response(JSON.stringify({ error: 'INVALID_JSON' }), { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser || !lastUser.content?.trim()) {
    return new Response(JSON.stringify({ error: 'EMPTY_MESSAGE' }), { status: 400 });
  }

  const model = isModelId(body.model) ? body.model : DEFAULT_MODEL;
  const systemPrompt =
    typeof body.systemPrompt === 'string' && body.systemPrompt.trim().length > 0
      ? body.systemPrompt.trim().slice(0, 6000)
      : DEFAULT_SYSTEM_PROMPT;
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.slice(0, 80) : '';
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const conversationId =
    typeof body.conversationId === 'string' && UUID_RE.test(body.conversationId)
      ? body.conversationId
      : crypto.randomUUID();

  const startedAt = Date.now();
  const persistence = { enabled: false };

  if (sessionId) {
    const { ok } = await dbCall<boolean>(
      async (client) => {
        const upsert = await client.from('chat_conversations').upsert(
          {
            id: conversationId,
            session_id: sessionId,
            title: lastUser.content.slice(0, 60) || 'محادثة جديدة',
            model,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'id', ignoreDuplicates: false }
        );
        if (upsert.error && upsert.error.code !== '23505') throw new Error(upsert.error.message);

        await client.from('chat_messages').insert({
          conversation_id: conversationId,
          role: 'user',
          content: lastUser.content
        });
        return true;
      },
      2500
    );
    persistence.enabled = ok;
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(
        sse('meta', {
          conversationId,
          model,
          persistence: persistence.enabled
        })
      );

      let full = '';
      const push = (text: string) => {
        full += text;
        controller.enqueue(sse('delta', { text }));
      };

      try {
        if (!apiKeyConfigured()) {
          const demo = demoReply(lastUser.content);
          for (const chunk of demo.match(/[\s\S]{1,24}/g) ?? []) {
            push(chunk);
            await new Promise((r) => setTimeout(r, 12));
          }
        } else {
          // بثّ مباشر من Gemini: كل جزء يصل يُدفع للمتصفح فوراً
          for await (const piece of streamGeminiReply({ model, systemPrompt, messages })) {
            if (piece) push(piece);
          }
        }

        if (persistence.enabled && sessionId && full.trim()) {
          void dbCall<boolean>(
            async (client) => {
              await client.from('chat_messages').insert({
                conversation_id: conversationId,
                role: 'assistant',
                content: full,
                model,
                latency_ms: Date.now() - startedAt
              });
              await client
                .from('chat_conversations')
                .update({ updated_at: new Date().toISOString() })
                .eq('id', conversationId);
              return true;
            },
            2500
          );
        }

        controller.enqueue(sse('done', { conversationId, latencyMs: Date.now() - startedAt }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
        const friendly = message.includes('GEMINI_ERROR')
          ? 'تعذر الاتصال بنموذج Gemini. تحقق من صحة المفتاح وحدود الاستخدام.'
          : 'حدث خطأ غير متوقع أثناء توليد الرد.';
        controller.enqueue(sse('error', { message: friendly, code: message.slice(0, 200) }));
      } finally {
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    }
  });
}
