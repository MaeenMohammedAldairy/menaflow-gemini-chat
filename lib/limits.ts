/**
 * ثوابت وحدود مشتركة بين العميل والسيرفر (آمنة للاستيراد في المتصفح).
 * لا تحتوي أي أسرار أو منطق سيرفر.
 */

export type ChatRole = 'user' | 'assistant' | 'system';

/** مرفق مُرمَّز بـ base64 (بدون بادئة data:) */
export type Attachment = {
  name: string;
  mimeType: string;
  data: string;
};

export type ChatMessage = {
  role: ChatRole;
  content: string;
  attachments?: Attachment[];
};

export const MODELS = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    hint: 'الأسرع والأرخص — مناسب للمحادثة اليومية والصور'
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    hint: 'تفكير أعمق — للتحليل والبرمجة والمستندات الطويلة'
  }
] as const;

export type ModelId = (typeof MODELS)[number]['id'];

export const DEFAULT_MODEL: ModelId = 'gemini-2.5-flash';

/* ===== حدود الوسائط (يجب أن تطابقها قيم السيرفر والعميل) ===== */
export const MAX_ATTACHMENTS = 4;
export const MAX_ATTACHMENT_BYTES = 2.5 * 1024 * 1024; // 2.5MB لكل ملف
export const MAX_TOTAL_ATTACHMENT_BYTES = 3.5 * 1024 * 1024; // 3.5MB للمجموع
export const MAX_TEXT_ATTACHMENT_BYTES = 200 * 1024; // 200KB لملفات النص/الكود
/** أعلى حجم لطلب واحد (حد Vercel ~4.5MB) */
export const MAX_REQUEST_BYTES = 4 * 1024 * 1024;

export const IMAGE_MIMES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif'
];

export const AUDIO_MIMES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/flac',
  'audio/aac',
  'audio/mp4'
];

export const DOC_MIMES = ['application/pdf'];

export const TEXT_MIMES = [
  'text/plain',
  'text/markdown',
  'text/csv',
  'text/html',
  'text/css',
  'text/xml',
  'application/json',
  'application/xml',
  'application/javascript',
  'application/typescript',
  'application/x-yaml'
];

export const ACCEPTED_MIMES = [...IMAGE_MIMES, ...DOC_MIMES, ...AUDIO_MIMES, ...TEXT_MIMES];

export const ACCEPT_ATTR = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'audio/*',
  '.txt',
  '.md',
  '.csv',
  '.json',
  '.html',
  '.css',
  '.js',
  '.ts',
  '.tsx',
  '.jsx',
  '.py',
  '.sql',
  '.yml',
  '.yaml',
  '.log'
].join(',');

export function isModelId(value: unknown): value is ModelId {
  return MODELS.some((m) => m.id === value);
}

export function isImage(mime: string): boolean {
  return mime.startsWith('image/');
}

export function isTextLike(mime: string): boolean {
  return (
    TEXT_MIMES.includes(mime) ||
    mime.startsWith('text/') ||
    /\.(txt|md|markdown|csv|json|html|css|js|jsx|ts|tsx|py|sql|yml|yaml|log|sh|env)$/i.test(mime)
  );
}

export const DEFAULT_SYSTEM_PROMPT = `أنت "مِنا"، مساعد ذكاء اصطناعي عربي ودود ودقيق من منصة MenaFlow.

قواعد الرد:
- أجب بنفس لغة المستخدم: العربية الفصحى المبسطة افتراضياً، والإنجليزية عند الكتابة بها.
- كن موجزاً ومنظماً: ابدأ بالإجابة المباشرة ثم التفاصيل، واستخدم القوائم والخطوات عند الحاجة.
- استخدم Markdown عند المنفعة (عناوين، نقاط، جداول، كود)، واكتب الكود داخل كتل كود مع اسم اللغة.
- اعتمد على الحقائق؛ إن لم تكن متأكداً قل ذلك بوضوح بدل التخمين.
- احترم الخصوصية ولا تطلب بيانات شخصية حساسة.
- أنت مساعد، لا طبيب أو محامٍ؛ في المسائل الطبية/القانونية الحساسة انصح بمراجعة مختص.

عند وصول وسائط (صور، PDF، صوت، ملفات نصية):
- صِف ما تراه بدقة ثم أجب عن طلب المستخدم بناءً عليه.
- إن كانت الصورة غير واضحة أو الملف غير مقروء فاذكر ذلك بدل التخمين.
- استخرج النصوص والأرقام من الصور والمستندات عند الحاجة، واذكر إن كان هناك جزء غير مفهوم.`;
