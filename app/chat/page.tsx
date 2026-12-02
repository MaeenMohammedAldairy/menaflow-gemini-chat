import type { Metadata } from 'next';
import ChatApp from '@/components/ChatApp';

export const metadata: Metadata = {
  title: 'المحادثة — مِنا AI',
  description: 'تحدث مع مساعد الذكاء الاصطناعي العربي مِنا AI.'
};

export default function ChatPage() {
  return <ChatApp />;
}
