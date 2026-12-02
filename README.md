# مِنا AI — menaflow-gemini-chat

مساعد ذكاء اصطناعي عربي (RTL) مبني على **Next.js 15 + TypeScript + Tailwind + Gemini + Supabase**، مع بثّ فوري للردود وحفظ للمحادثات.

- 🏠 صفحة تسويقية عربية: `/`
- 💬 تطبيق المحادثة: `/chat`
- 🔌 واجهات API: `/api/chat`, `/api/conversations`, `/api/messages`, `/api/feedback`

## التشغيل

```bash
npm install
cp .env.example .env.local   # املأ المتغيرات
npm run dev                  # http://localhost:3000
```

بدون `GEMINI_API_KEY` يعمل الموقع في **وضع تجريبي** (ردود محاكاة)، وبدون Supabase يحفظ المحادثات في متصفح المستخدم.

## متغيرات البيئة

| المتغير | إلزامي | الوصف |
|---|---|---|
| `GEMINI_API_KEY` | نعم للردود الحقيقية | مفتاح من [Google AI Studio](https://aistudio.google.com/apikey) — سيرفر فقط |
| `SUPABASE_URL` | اختياري | رابط مشروع Supabase |
| `SUPABASE_SECRET_KEY` | اختياري | مفتاح service/secret — سيرفر فقط |
| `GEMINI_MODEL` | اختياري | افتراضياً `gemini-2.5-flash` |

## النشر على Vercel

1. اربط المستودع بمشروع Vercel (Framework: Next.js).
2. أضف متغيرات البيئة أعلاه (Production + Preview).
3. Deploy.

## قاعدة البيانات (Supabase)

شغّل SQL التالي في SQL Editor:

```sql
create table if not exists public.chat_conversations (
  id uuid primary key,
  session_id text not null,
  title text not null default 'محادثة جديدة',
  model text not null default 'gemini-2.5-flash',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chat_conversations_session_idx
  on public.chat_conversations (session_id, updated_at desc);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  model text,
  latency_ms integer,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_conversation_idx
  on public.chat_messages (conversation_id, created_at asc);

create table if not exists public.chat_feedback (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.chat_messages(id) on delete cascade,
  session_id text not null,
  rating text not null check (rating in ('up','down')),
  created_at timestamptz not null default now()
);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_feedback enable row level security;

revoke all on public.chat_conversations from anon, authenticated;
revoke all on public.chat_messages from anon, authenticated;
revoke all on public.chat_feedback from anon, authenticated;
```

## خطة المشروع

راجع **[docs/PLAN.md](docs/PLAN.md)** للتوصيات الكاملة وخطة التنفيذ بالمراحل والميزانية والمخاطر ومؤشرات النجاح.
