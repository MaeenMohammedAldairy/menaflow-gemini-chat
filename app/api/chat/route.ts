import { NextRequest } from 'next/server';
import { dbCall } from '@/lib/supabase';
import {
  DEFAULT_MODEL,
  DEFAULT_SYSTEM_PROMPT,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
  MAX_TOTAL_ATTACHMENT_BYTES,
  MAX_TEXT_ATTACHMENT_BYTES,
  isModelId,
  isTextLike,
  type Attachment,
  type ChatMessage
} from '@/lib/limits';
import { apiKeyConfigured, streamGeminiReply } from '@/lib/gemini';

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

/** تنظيف المرفقات والتحقق من الحجم والنوع قبل لمس أي مزوّد */
function sanitizeAttachments(raw: unknown): { files: Attachment[]; error?: string } {
  if (!Array.isArray(raw) || raw.length === 0) return { files: [] };
  if (raw.length > MAX_ATTACHMENTS) {
    return { files: [], error: `الحد الأقصى ${MAX_ATTACHMENTS} مرفقات لكل رسالة.` };
  }

  const files: Attachment[] = [];
  let total = 0;

  for (const item of raw) {
    const file = item as Partial<Attachment>;
    if (!file || typeof file.data !== 'string' || typeof file.mimeType !== 'string') {
      return { files: [], error: 'مرفق غير صالح.' };
    }
    if (!/^[a-z]+\/[a-z0-9.+-]+$/i.test(file.mimeType)) {
      return { files: [], error: 'نوع ملف غير مدعوم.' };
    }

    const bytes = Math.floor((file.data.length * 3) / 4);
    const limit = isTextLike(file.mimeType) ? MAX_TEXT_ATTACHMENT_BYTES : MAX_ATTACHMENT_BYTES;
    if (bytes > limit) {
      return { files: [], error: `حجم الملف «${file.name ?? ''}» أكبر من الحد المسموح.` };
    }

    total += bytes;
    if (total > MAX_TOTAL_ATTACHMENT_BYTES) {
      return { files: [], error: 'مجموع حجم المرفقات أكبر من الحد المسموح في رسالة واحدة.' };
    }

    files.push({
      name: String(file.name ?? 'file').slice(0, 120),
      mimeType: file.mimeType,
      data: file.data
    });
  }

  return { files };
}

function demoReply(userText: string, files: Attachment[]) {
  const parts = [
    '**وضع العرض التجريبي** — لم يتم إعداد مفتاح Gemini بعد.',
    files.length
      ? `استلمت ${files.length} وسائط: ${files.map((f) => `\`${f.name}\``).join('، ')} ✔`
      : '',
    userText ? `رسالتك: «${userText.slice(0, 180)}»` : '',
    'لتشغيل التحليل الحقيقي للصور والمستندات:',
    '1. احصل على مفتاح من [Google AI Studio](https://aistudio.google.com/apikey).',
    '2. أضِفه في Vercel → Settings → Environment Variables باسم GEMINI_API_KEY.',
    '3. أعد النشر (Redeploy).',
    'بعد ذلك ستعمل الردود والبثّ وتحليل الوسائط تلقائياً. ✨'
  ];
  return parts.filter(Boolean).join('\n\n');
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return new Response(JSON.stringify({ error: 'INVALID_JSON' }), { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages.slice(-24) : [];
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser || (!lastUser.content?.trim() && !lastUser.attachments?.length)) {
    return new Response(JSON.stringify({ error: 'EMPTY_MESSAGE' }), { status: 400 });
  }

  // تنظيف كل مرفقات المحادثة (وليس الأخيرة فقط) لضمان حدود ثابتة
  const cleaned: ChatMessage[] = [];
  for (const message of messages) {
    const { files, error } = sanitizeAttachments(message.attachments);
    if (error) {
      return new Response(JSON.stringify({ error: 'ATTACHMENT_REJECTED', message: error }), { status: 413 });
    }
    cleaned.push({
      role: message.role === 'assistant' ? 'assistant' : message.role === 'system' ? 'system' : 'user',
      content: typeof message.content === 'string' ? message.content.slice(0, 30_000) : '',
      attachments: files
    });
  }

  const lastUserClean = [...cleaned].reverse().find((m) => m.role === 'user')!;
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

  // نحفظ نصاً مفهوماً في قاعدة البيانات بدل base64 الضخم
  const tableText = lastUserClean.content?.trim()
    ? lastUserClean.content
    : lastUserClean.attachments?.length
      ? `📎 ${lastUserClean.attachments.map((f) => f.name).join('، ')}`
      : 'رسالة وسائط';

  const startedAt = Date.now();
  const persistence = { enabled: false };

  if (sessionId) {
    const { ok } = await dbCall<boolean>(
      async (client) => {
        const upsert = await client.from('chat_conversations').upsert(
          {
            id: conversationId,
            session_id: sessionId,
            title: tableText.slice(0, 60) || 'محادثة جديدة',
            model,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'id', ignoreDuplicates: false }
        );
        if (upsert.error && upsert.error.code !== '23505') throw new Error(upsert.error.message);

        await client.from('chat_messages').insert({
          conversation_id: conversationId,
          role: 'user',
          content: tableText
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
          persistence: persistence.enabled,
          attachments: lastUserClean.attachments?.length ?? 0
        })
      );

      let full = '';
      const push = (text: string) => {
        full += text;
        controller.enqueue(sse('delta', { text }));
      };

      try {
        if (!apiKeyConfigured()) {
          const demo = demoReply(lastUserClean.content ?? '', lastUserClean.attachments ?? []);
          for (const chunk of demo.match(/[\s\S]{1,24}/g) ?? []) {
            push(chunk);
            await new Promise((r) => setTimeout(r, 12));
          }
        } else {
          for await (const piece of streamGeminiReply({
            model,
            systemPrompt,
            messages: cleaned
          })) {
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
        const friendly =
          message.includes('GEMINI_ERROR')
            ? 'تعذر الاتصال بنموذج Gemini. تحقق من صحة المفتاح وحدود الاستخدام، أو من نوع الوسائط.'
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
