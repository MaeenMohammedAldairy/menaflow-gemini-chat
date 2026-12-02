import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'مِنا AI — مساعد ذكاء اصطناعي عربي',
  description:
    'مِنا AI: مساعد ذكاء اصطناعي عربي مبني على Gemini، بردود فورية، وتحليل للصور والمستندات والملفات الصوتية، من MenaFlow.',
  keywords: ['ذكاء اصطناعي', 'مساعد عربي', 'Gemini', 'شات بوت', 'تحليل صور', 'MenaFlow'],
  authors: [{ name: 'MenaFlow' }],
  metadataBase: new URL('https://menaflow-gemini-chat.vercel.app'),
  openGraph: {
    title: 'مِنا AI — مساعد ذكاء اصطناعي عربي',
    description: 'اسأل بالعربية أو الإنجليزية، وأرفق صوراً ومستندات ليحللها معك — ببثّ مباشر للردود.',
    type: 'website',
    locale: 'ar_YE',
    siteName: 'مِنا AI'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'مِنا AI — مساعد ذكاء اصطناعي عربي',
    description: 'مساعد عربي على Gemini مع دعم الصور وPDF والملفات الصوتية.'
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: '#080b14',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="font-sans">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap"
        />
        <link
          rel="icon"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%236d5ef0'/%3E%3Cpath d='M7 23V13a3 3 0 016 0v10M13 23v-7a3 3 0 016 0v7M19 23V13a3 3 0 016 0v10' stroke='%2308101e' stroke-width='2.6' stroke-linecap='round' fill='none'/%3E%3C/svg%3E"
        />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
