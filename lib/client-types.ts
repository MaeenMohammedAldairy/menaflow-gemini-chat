import type { ModelAttachment } from './media';

export type ChatRole = 'user' | 'assistant';

/** مرفق في واجهة المستخدم: يحتوي dataUrl للمعاينة والبيانات المرسلة */
export type UiAttachment = ModelAttachment;

export type UiMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
  attachments?: UiAttachment[];
  pending?: boolean;
  error?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  model: string;
  updated_at: string;
};

export const SUGGESTIONS = [
  { icon: '📷', title: 'حلّل صورة', prompt: 'حلّل هذه الصورة: صِف العناصر، واقرأ أي نص ظاهر فيها، ثم اقترح 3 أفكار عملية مرتبطة بها.', needsImage: true },
  { icon: '📄', title: 'لخّص ملف PDF', prompt: 'لخّص لي هذا المستند في 10 نقاط، ثم استخرج أي أرقام أو تواريخ أو التزامات مهمة.', needsImage: true },
  { icon: '🧾', title: 'اقرأ فاتورة', prompt: 'استخرج من هذه الفاتورة: أسماء الأصناف، الكميات، الأسعار، والمجموع النهائي في جدول Markdown.', needsImage: true },
  { icon: '🎓', title: 'تعلّم سريع', prompt: 'علّمني أساسيات التسويق الرقمي في 7 أيام بخطة يومية قصيرة وقابلة للتنفيذ.' }
];

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
