import Link from 'next/link';
import Logo from './Logo';

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo size={32} />
          <span className="text-lg font-bold tracking-tight text-white">مِنا AI</span>
          <span className="chip hidden sm:inline-flex">beta</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex">
          <a className="hover:text-white" href="#features">المزايا</a>
          <a className="hover:text-white" href="#how">كيف يعمل</a>
          <a className="hover:text-white" href="#pricing">الأسعار</a>
          <a className="hover:text-white" href="#faq">الأسئلة</a>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/chat" className="btn-primary !px-4 !py-2 text-[13px]">
            ابدأ المحادثة
          </Link>
        </div>
      </div>
    </header>
  );
}
