import Link from 'next/link';
import Logo from '@/components/Logo';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <div className="mx-auto w-fit"><Logo size={56} /></div>
        <p className="mt-6 text-6xl font-bold text-white">404</p>
        <h1 className="mt-3 text-xl font-semibold text-white">الصفحة غير موجودة</h1>
        <p className="mt-2 text-sm text-slate-400">ربما تغيّر الرابط أو حُذفت الصفحة.</p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/" className="btn-ghost">الرئيسية</Link>
          <Link href="/chat" className="btn-primary">افتح المحادثة</Link>
        </div>
      </div>
    </main>
  );
}
