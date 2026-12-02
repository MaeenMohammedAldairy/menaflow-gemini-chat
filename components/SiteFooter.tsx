import Link from 'next/link';
import Logo from './Logo';

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-white/5 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo size={28} />
          <div className="text-sm">
            <p className="font-semibold text-white">مِنا AI</p>
            <p className="text-slate-500">مساعد ذكاء اصطناعي عربي من MenaFlow</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm text-slate-400">
          <Link href="/chat" className="hover:text-white">المحادثة</Link>
          <a href="#pricing" className="hover:text-white">الأسعار</a>
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="hover:text-white">
            مفتاح Gemini
          </a>
          <span className="text-slate-600">© {new Date().getFullYear()} MenaFlow</span>
        </div>
      </div>
    </footer>
  );
}
