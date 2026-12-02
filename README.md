# مِنا AI — menaflow-gemini-chat

تطبيق محادثة ذكاء اصطناعي عربي (RTL) مبني على **Next.js 16 + TypeScript + Tailwind + Gemini + Supabase**، يدعم **إرسال الوسائط** (صور، PDF، صوت، ملفات نصية) مع بثّ فوري للردود.

- 💬 المحادثة: `/chat` (والجذر `/` يحوّل إليه مباشرة — لا توجد صفحة هبوط)
- 🔌 API: `/api/chat`, `/api/conversations`, `/api/messages`, `/api/feedback`

## التشغيل

```bash
npm install
cp .env.example .env.local   # املأ المتغيرات
npm run dev                  # http://localhost:3000
```

بدون `GEMINI_API_KEY` يعمل الموقع في **وضع تجريبي** (ردود محاكاة تؤكد استلام الوسائط)، وبدون Supabase يحفظ المحادثات النصية في متصفح المستخدم.

## متغيرات البيئة

| المتغير | إلزامي | الوصف |
|---|---|---|
| `GEMINI_API_KEY` | نعم للردود الحقيقية | من [Google AI Studio](https://aistudio.google.com/apikey) — سيرفر فقط |
| `SUPABASE_URL` | اختياري | رابط مشروع Supabase |
| `SUPABASE_SECRET_KEY` | اختياري | مفتاح service/secret — سيرفر فقط |
| `GEMINI_MODEL` | اختياري | افتراضياً `gemini-2.5-flash` |

## دعم الوسائط

| النوع | الصيغ | الحد |
|---|---|---|
| صور | PNG, JPEG, WebP, GIF | 2.5MB |
| مستندات | PDF | 2.5MB |
| صوت | MP3, WAV, OGG, M4A, FLAC | 2.5MB |
| نص/كود | md, txt, csv, json, js, ts, tsx, py, sql, yml… | 200KB |

حتى **4 مرفقات** لكل رسالة، و**3.5MB** مجموع. الإرفاق عبر زر 📎 أو السحب والإفلات أو اللصق من الحافظة.
الحدود قابلة للتعديل من `lib/limits.ts` فقط (يتشاركها العميل والسيرفر).

> المرفقات **لا تُخزَّن** في قاعدة البيانات: تُرسل للتحليل فقط، ويُحفظ وصف نصي مثل `📎 invoice.pdf` مع الرسالة.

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

## خطط التنفيذ

- **[docs/PLAN.md](docs/PLAN.md)** — التوصيات وخطة المشروع الأصلية بالمراحل والميزانية.
- **[docs/PLAN-V2.md](docs/PLAN-V2.md)** — تحديث V2: حذف صفحة الهبوط ودعم الوسائط.
- **[docs/PROGRESS.md](docs/PROGRESS.md)** — سجل التنفيذ والحالة الحالية.
