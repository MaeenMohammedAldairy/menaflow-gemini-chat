import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

const features = [
  {
    icon: '⚡',
    title: 'بثّ فوري للردود',
    body: 'تشاهد الإجابة تُكتب حرفاً بحرف عبر Streaming، فلا تنتظر انتهاء التوليد كاملاً.'
  },
  {
    icon: '🗂️',
    title: 'محادثات محفوظة',
    body: 'كل جلسة تُحفظ تلقائياً في Supabase، فتعود لمحادثاتك السابقة من أي جهاز بنفس المتصفح.'
  },
  {
    icon: '🈯',
    title: 'عربي أولاً',
    body: 'واجهة RTL بخط عربي احترافي، ونموذج يجيب بالعربية الفصحى المبسطة دون فلسفة زائدة.'
  },
  {
    icon: '🧠',
    title: 'نموذجان للاختيار',
    body: 'Flash للسرعة والتكلفة المنخفضة، وPro للتحليل العميق والبرمجة والنصوص الطويلة.'
  },
  {
    icon: '🔐',
    title: 'مفتاحك محمي',
    body: 'يُستدعى Gemini من السيرفر فقط؛ لا يصل مفتاح API إلى المتصفح إطلاقاً.'
  },
  {
    icon: '🎛️',
    title: 'شخصية قابلة للتخصيص',
    body: 'غيّر تعليمات النظام لتحصل على مساعد مخصص لمجالك: تعليم، تجارة، برمجة أو دعم عملاء.'
  }
];

const steps = [
  { n: '01', t: 'اكتب سؤالك', d: 'بالعربية أو الإنجليزية، بأي طول تريده.' },
  { n: '02', t: 'اختر النموذج', d: 'Flash للسرعة أو Pro للتفكير العميق.' },
  { n: '03', t: 'تابع البث', d: 'الرد يظهر لحظياً مع تنسيق Markdown وأكواد قابلة للنسخ.' },
  { n: '04', t: 'احفظ وشارك', d: 'المحادثة تُحفظ تلقائياً ويمكنك استئنافها أو حذفها متى شئت.' }
];

const plans = [
  {
    name: 'مجاني',
    price: '0',
    note: 'ابدأ الآن بدون بطاقة',
    items: ['محادثات غير محدودة عملياً', 'نموذج Flash', 'حفظ المحادثات', 'دعم عربي'],
    cta: 'ابدأ مجاناً',
    highlight: false
  },
  {
    name: 'Pro',
    price: '19',
    note: 'للمحترفين وأصحاب المشاريع',
    items: ['كل ما في المجاني', 'نموذج Pro', 'شخصيات مخصصة', 'تصدير المحادثات', 'أولوية في الدعم'],
    cta: 'جرّب Pro',
    highlight: true
  },
  {
    name: 'فريق',
    price: '49',
    note: 'لكل مقعد — للشركات',
    items: ['كل ما في Pro', 'مشاركة المحادثات', 'لوحة إدارة الأعضاء', 'تسجيل استخدام', 'SLA 99.9%'],
    cta: 'تواصل معنا',
    highlight: false
  }
];

const faqs = [
  {
    q: 'من أي نموذج يأتي الذكاء؟',
    a: 'يعتمد الموقع على Google Gemini عبر REST API مع بثّ SSE، ويمكن تبديل النموذج من المتغير GEMINI_MODEL.'
  },
  {
    q: 'هل تُخزَّن محادثاتي؟',
    a: 'تُخزَّن المحادثات في Supabase مرتبطة بمعرّف جلسة عشوائي في متصفحك، ولا تُربط بهوية شخصية. يمكنك حذف أي محادثة نهائياً من الشريط الجانبي.'
  },
  {
    q: 'هل أحتاج مفتاح API؟',
    a: 'لتشغيل الردود الحقيقية نعم: مفتاح مجاني من Google AI Studio يوضع في GEMINI_API_KEY على Vercel. بدون المفتاح يعمل الموقع في وضع عرض تجريبي.'
  },
  {
    q: 'كم تكلفة التشغيل؟',
    a: 'الاستضافة على Vercel Hobby مجانية، وقاعدة Supabase المجانية تكفي للبداية، واستهلاك Gemini Flash منخفض جداً للتجربة.'
  }
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-4">
        {/* HERO */}
        <section className="relative grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
          <div className="animate-rise">
            <span className="chip mb-5">
              <span className="h-2 w-2 rounded-full bg-mint-400" />
              مدعوم بـ Gemini 2.5
            </span>
            <h1 className="text-4xl font-bold leading-[1.25] tracking-tight text-white sm:text-5xl">
              مساعد ذكاء اصطناعي
              <span className="bg-gradient-to-l from-glow-400 via-glow-500 to-mint-400 bg-clip-text text-transparent">
                {' '}يتحدث لغتك
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              اطرح سؤالك، حلّل ملفاتك الفكرية، اكتب محتوى، أو تعلّم مهارة جديدة — مع ردود فورية
              بالعربية والإنجليزية، وواجهة صُممت من اليمين إلى اليسار منذ السطر الأول.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/chat" className="btn-primary px-6 py-3 text-sm">
                ابدأ المحادثة مجاناً
                <span aria-hidden>←</span>
              </Link>
              <a href="#features" className="btn-ghost px-6 py-3 text-sm">
                تعرّف على المزايا
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span>✓ بدون بطاقة بنكية</span>
              <span>✓ محادثات محفوظة</span>
              <span>✓ مفتاح API محمي على السيرفر</span>
            </div>
          </div>

          {/* Mock chat */}
          <div className="relative animate-rise" style={{ animationDelay: '120ms' }}>
            <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr from-glow-500/20 via-transparent to-mint-500/20 blur-2xl" />
            <div className="glass rounded-3xl p-4 shadow-2xl shadow-black/40">
              <div className="mb-3 flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-mint-400/70" />
                <span className="ms-auto text-[11px] text-slate-500">مِنا AI · محادثة</span>
              </div>

              <div className="space-y-3 text-[13px]">
                <div className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md bg-glow-500/85 px-4 py-2.5 text-white">
                  اكتب لي خطة تسويق لمتجر قهوة مختصة في صنعاء خلال 30 يوماً ☕
                </div>
                <div className="w-fit max-w-[92%] rounded-2xl rounded-tl-md border border-white/10 bg-white/[0.05] px-4 py-3 text-slate-200">
                  <p className="font-semibold text-white">خطة 30 يوماً — 4 مراحل:</p>
                  <ul className="mt-2 list-disc space-y-1 ps-4 text-slate-300">
                    <li>الأسبوع 1: بناء الهوية وتصوير المنتج.</li>
                    <li>الأسبوع 2: إطلاق إنستغرام + عرض افتتاحي.</li>
                    <li>الأسبوع 3: برنامج ولاء وتقييمات العملاء.</li>
                    <li>الأسبوع 4: تحليل الأرقام وإعادة الاستهداف.</li>
                  </ul>
                  <p className="mt-2 text-slate-400">مؤشر النجاح: 300 عميل أول + 40% عودة.</p>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="caret" /> يُكتب الآن…
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['2.5', 'إصدار Gemini'],
            ['<1s', 'زمن أول حرف'],
            ['RTL', 'واجهة عربية أصلية'],
            ['100%', 'حماية المفتاح'],
          ].map(([big, small]) => (
            <div key={small} className="card text-center">
              <p className="text-2xl font-bold text-white">{big}</p>
              <p className="mt-1 text-xs text-slate-400">{small}</p>
            </div>
          ))}
        </section>

        {/* FEATURES */}
        <section id="features" className="scroll-mt-24 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-white">كل ما تحتاجه في مكان واحد</h2>
            <p className="mt-3 text-slate-400">
              بُني الموقع ليكون سريعاً، آمناً، وقابلاً للتوسّع من أول يوم.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="card transition hover:-translate-y-1 hover:border-white/20">
                <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-lg">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-400">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HOW */}
        <section id="how" className="scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.03] p-8 sm:p-12">
          <h2 className="text-3xl font-bold text-white">كيف يعمل؟</h2>
          <p className="mt-3 max-w-xl text-slate-400">أربع خطوات فقط من السؤال إلى الإجابة.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <div key={s.n} className="relative">
                <span className="text-xs font-bold tracking-widest text-glow-400">{s.n}</span>
                <h3 className="mt-2 font-semibold text-white">{s.t}</h3>
                <p className="mt-1.5 text-sm leading-7 text-slate-400">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="scroll-mt-24 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-white">خطط بسيطة وواضحة</h2>
            <p className="mt-3 text-slate-400">ابدأ مجاناً، وارتقِ عندما ينمو استخدامك.</p>
          </div>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl border p-6 ${
                  p.highlight
                    ? 'border-glow-400/50 bg-gradient-to-b from-glow-500/15 to-transparent'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                {p.highlight && (
                  <span className="absolute -top-3 right-5 rounded-full bg-glow-500 px-3 py-1 text-[11px] font-bold text-white">
                    الأكثر شعبية
                  </span>
                )}
                <h3 className="font-semibold text-white">{p.name}</h3>
                <p className="mt-1 text-xs text-slate-400">{p.note}</p>
                <p className="mt-4 flex items-end gap-1">
                  <span className="text-4xl font-bold text-white">${p.price}</span>
                  <span className="pb-1 text-sm text-slate-400">/شهرياً</span>
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                  {p.items.map((i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-0.5 text-mint-400">✓</span>
                      {i}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/chat"
                  className={`mt-6 w-full ${p.highlight ? 'btn-primary' : 'btn-ghost'}`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 py-8">
          <h2 className="text-3xl font-bold text-white">أسئلة متكررة</h2>
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {faqs.map((f) => (
              <details key={f.q} className="card group cursor-pointer">
                <summary className="flex items-center justify-between gap-3 font-semibold text-white marker:hidden">
                  {f.q}
                  <span className="text-slate-500 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-7 text-slate-400">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="my-16 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-l from-glow-600/25 via-ink-900 to-mint-500/15 p-10 text-center">
          <h2 className="text-3xl font-bold text-white">جاهز لتبدأ؟</h2>
          <p className="mx-auto mt-3 max-w-md text-slate-300">
            جرّب مِنا AI الآن — لا تسجيل، لا بطاقة، فقط سؤالك.
          </p>
          <Link href="/chat" className="btn-primary mx-auto mt-6 px-7 py-3">
            افتح المحادثة
          </Link>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
