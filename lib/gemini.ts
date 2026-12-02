import { isTextLike, type Attachment, type ChatMessage, type ModelId } from './limits';

export function apiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && !key.includes('PASTE_YOUR'));
}

type GeminiPart = { text?: string; inlineData?: { mimeType: string; data: string } };

/** يحوّل رسالة واحدة إلى أجزاء Gemini، مع دعم الوسائط المتعددة */
function toGeminiParts(message: ChatMessage): GeminiPart[] {
  const parts: GeminiPart[] = [];
  const text = message.content?.trim();
  const files = message.attachments ?? [];

  if (text) parts.push({ text });

  for (const file of files) {
    if (isTextLike(file.mimeType)) {
      const decoded = Buffer.from(file.data, 'base64').toString('utf8');
      parts.push({ text: `\n\n--- ملف مرفق: ${file.name} ---\n${decoded.slice(0, 60_000)}` });
    } else {
      parts.push({ inlineData: { mimeType: file.mimeType, data: file.data } });
    }
  }

  if (parts.length === 0) parts.push({ text: 'حلّل الوسائط المرفقة.' });
  return parts;
}

/**
 * بثّ الردود من Gemini REST API (streamGenerateContent + SSE).
 * REST مباشرة = اعتماديات أقل وعمل موثوق للبث على Vercel.
 */
export async function* streamGeminiReply(options: {
  model: ModelId;
  systemPrompt: string;
  messages: ChatMessage[];
  temperature?: number;
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY_MISSING');

  const { model, systemPrompt, messages, temperature = 0.8, signal } = options;

  const contents = messages
    .filter((m) => m.role !== 'system' && (m.content?.trim() || m.attachments?.length))
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: toGeminiParts(m)
    }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:streamGenerateContent?alt=sse`,
    {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature,
          topP: 0.95,
          maxOutputTokens: 8192
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' }
        ]
      })
    }
  );

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '');
    throw new Error(`GEMINI_ERROR ${res.status} ${detail.slice(0, 500)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const json = JSON.parse(payload);
        const parts: GeminiPart[] = json?.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (part.text) yield part.text;
        }
      } catch {
        // نتجاهل الأجزاء غير المكتملة
      }
    }
  }
}

export type { Attachment, ChatMessage, ModelId };
