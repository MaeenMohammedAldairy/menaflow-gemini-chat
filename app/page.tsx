import { redirect } from 'next/navigation';

/** حُذفت صفحة الهبوط — الجذر يحوّل مباشرة إلى المحادثة */
export default function RootPage() {
  redirect('/chat');
}
