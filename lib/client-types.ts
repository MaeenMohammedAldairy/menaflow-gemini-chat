export type ChatRole = 'user' | 'assistant';

export type UiMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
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
  { icon: '📊', title: 'خطة عمل', prompt: 'اكتب لي خطة عمل مختصرة لمشروع تطبيق توصيل في صنعاء، مع دراسة المنافسين والتكاليف المتوقعة.' },
  { icon: '✍️', title: 'كتابة محتوى', prompt: 'اكتب 5 منشورات تسويقية قصيرة لإنستغرام لمتجر عطور عربي، بلهجة خليجية بسيطة.' },
  { icon: '💻', title: 'مساعدة برمجية', prompt: 'اشرح لي الفرق بين Server Components وClient Components في Next.js 15 مع مثال عملي.' },
  { icon: '🎓', title: 'تعلّم سريع', prompt: 'علّمني أساسيات التسويق الرقمي في 7 أيام بخطة يومية قصيرة وقابلة للتنفيذ.' }
];

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
