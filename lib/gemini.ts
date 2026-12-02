export type ChatRole = 'user' | 'assistant' | 'system';

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export const MODELS = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    hint: 'الأسرع والأرخص — مناسب للمحادثة اليومية'
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    hint: 'تفكير أعمق — للتحليل والبرمجة والنصوص الطويلة'
  }
] as const;

export type ModelId = (typeof MODELS)[number]['id'];

export const DEFAULT_MODEL: ModelId = 'gemini-2.5-flash';

export function isModelId(value: unknown): value is ModelId {
  return MODELS.some((m) => m.id === value);
}

export function apiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 10 && !key.includes('PASTE_YOUR'));
}

type GeminiPart = { text?: string };

/**
 * بثّ الردود من Gemini REST API (streamGenerateContent + SSE).
 * نستخدم REST مباشرة لتقليل الاعتماديات وضمان عمل البث على Vercel.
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
    .filter((m) => m.role !== 'system' && m.content.trim().length > 0)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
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

export const DEFAULT_SYSTEM_PROMPT = `أنت "مِنا"، مساعد ذكاء اصطناعي عربي ودود ودقيق من منصة MenaFlow.

قواعد الرد:
- أجب بنفس لغة المستخدم: العربية الفصحى المبسطة افتراضياً، والإنجليزية عند الكتابة بها.
- كن موجزاً ومنظماً: ابدأ بالإجابة المباشرة ثم التفاصيل، واستخدم القوائم والخطوات عند الحاجة.
- استخدم Markdown عند المنفعة (عناوين، نقاط، جداول، كود)، واكتب الكود داخل كتل كود مع اسم اللغة.
- اعتمد على الحقائق؛ إن لم تكن متأكداً قل ذلك بوضوح بدل التخمين.
- احترم الخصوصية ولا تطلب بيانات شخصية حساسة.
- أنت مساعد، لا طبيب أو محامٍ؛ في المسائل الطبية/القانونية الحساسة انصح بمراجعة مختص.`;
